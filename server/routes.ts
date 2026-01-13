import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertUserSchema } from "@shared/schema";
import { api, WS_EVENTS, type GameState } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  app.use(session({
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === "production",
    }
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) return done(null, false, { message: "User not found" });
      if (user.password !== password) return done(null, false, { message: "Incorrect password" }); // In production use hashing!
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // API Routes
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByUsername(data.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }
      const user = await storage.createUser(data);
      req.login(user, (err) => {
        if (err) return res.status(500).json({ message: "Login failed after register" });
        res.status(201).json(user);
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout(() => {
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.json(null);
    res.json(req.user);
  });

  // Room Routes
  app.post(api.rooms.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const room = await storage.createRoom(user.id);
    await storage.addPlayer(room.id, user.id, user.username);
    res.status(201).json(room);
  });

  app.post(api.rooms.join.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { code } = req.body;
    const room = await storage.getRoomByCode(code);
    if (!room) return res.status(404).json({ message: "Room not found" });
    
    const user = req.user as any;
    await storage.addPlayer(room.id, user.id, user.username);
    res.json(room);
  });

  app.get(api.rooms.get.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const room = await storage.getRoom(id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    const players = await storage.getPlayers(id);
    res.json({ room, players });
  });

  app.post(api.rooms.startGame.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const room = await storage.getRoom(id);
    if (!room) return res.status(404).json({ message: "Room not found" });
    if (room.status !== 'waiting') return res.status(400).json({ message: "Game already started" });
    
    // Assign roles logic here
    const players = await storage.getPlayers(id);
    if (players.length < 1) return res.status(400).json({ message: "Not enough players" });

    // Shuffle and assign infected
    const shuffled = [...players].sort(() => 0.5 - Math.random());
    const infectedCount = Math.ceil(players.length / 5); // 1 infected per 5 players
    
    for (let i = 0; i < shuffled.length; i++) {
      const role = i < infectedCount ? 'infected' : 'human';
      await storage.updatePlayerRole(shuffled[i].id, role);
    }

    await storage.updateRoomStatus(id, 'day_discussion');
    broadcastState(id);
    res.json({ message: "Game started" });
  });

  app.post(api.rooms.vote.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const roomId = parseInt(req.params.id);
    const user = req.user as any;
    const { targetId } = req.body;
    
    const room = await storage.getRoom(roomId);
    if (!room) return res.status(404).json({ message: "Room not found" });
    if (room.status !== 'day_voting') return res.status(400).json({ message: "Not voting phase" });

    const player = await storage.getPlayer(user.id, roomId);
    if (!player || !player.isAlive) return res.status(400).json({ message: "You cannot vote" });

    await storage.castVote(roomId, room.dayCount, player.id, targetId);
    
    // Check if everyone voted
    const votes = await storage.getVotes(roomId, room.dayCount);
    const players = await storage.getPlayers(roomId);
    const livingPlayers = players.filter(p => p.isAlive);
    
    if (votes.length >= livingPlayers.length) {
      // Calculate result
      const tallies: Record<number | string, number> = {};
      votes.forEach(v => {
        const key = v.targetId === null ? 'skip' : v.targetId;
        tallies[key] = (tallies[key] || 0) + 1;
      });

      let maxVotes = 0;
      let eliminatedId: number | null = null;
      let skipVotes = tallies['skip'] || 0;

      Object.entries(tallies).forEach(([target, count]) => {
        if (target !== 'skip' && count > maxVotes) {
          maxVotes = count;
          eliminatedId = parseInt(target);
        }
      });

      if (eliminatedId && maxVotes > skipVotes) {
        await storage.setPlayerAlive(eliminatedId, false);
        await storage.addMessage(roomId, null, `Player was ejected by vote.`);
      } else {
        await storage.addMessage(roomId, null, `No one was ejected.`);
      }

      await storage.updateRoomStatus(roomId, 'night');
    }
    
    broadcastState(roomId);
    res.json({ message: "Vote cast" });
  });

  app.post(api.rooms.action.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const roomId = parseInt(req.params.id);
    const user = req.user as any;
    const { targetId, action } = req.body;

    const room = await storage.getRoom(roomId);
    if (!room || room.status !== 'night') return res.status(400).json({ message: "Not night phase" });
    
    const player = await storage.getPlayer(user.id, roomId);
    if (!player || player.role !== 'infected') return res.status(400).json({ message: "Not authorized" });

    if (action === 'attack') {
        await storage.setPlayerAlive(targetId, false);
        await storage.addMessage(roomId, null, `A player was killed during the night.`);
        
        await storage.incrementDay(roomId);
        await storage.updateRoomStatus(roomId, 'day_discussion');
        broadcastState(roomId);
    }

    res.json({ message: "Action processed" });
  });


  // WebSocket Setup
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const roomClients = new Map<number, Set<WebSocket>>();

  wss.on('connection', (ws, req) => {
    // Basic session parsing from cookie would be ideal here, 
    // but for MVP we can rely on client sending join message first
    
    let currentRoomId: number | null = null;

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'join_room') {
          const roomId = message.roomId;
          currentRoomId = roomId;
          
          if (!roomClients.has(roomId)) {
            roomClients.set(roomId, new Set());
          }
          roomClients.get(roomId)!.add(ws);
          
          // Send initial state
          const room = await storage.getRoom(roomId);
          const players = await storage.getPlayers(roomId);
          const messages = await storage.getMessages(roomId);
          ws.send(JSON.stringify({
            type: WS_EVENTS.STATE_UPDATE,
            state: { room, players, messages }
          }));
        } else if (message.type === WS_EVENTS.CHAT_MESSAGE) {
          if (currentRoomId) {
            await storage.addMessage(currentRoomId, message.playerId, message.content);
            broadcastState(currentRoomId);
          }
        }
      } catch (err) {
        console.error("WS Error", err);
      }
    });

    ws.on('close', () => {
      if (currentRoomId && roomClients.has(currentRoomId)) {
        roomClients.get(currentRoomId)!.delete(ws);
        if (roomClients.get(currentRoomId)!.size === 0) {
          roomClients.delete(currentRoomId);
        }
      }
    });
  });

  async function broadcastState(roomId: number) {
    if (!roomClients.has(roomId)) return;
    
    const room = await storage.getRoom(roomId);
    const players = await storage.getPlayers(roomId);
    const messages = await storage.getMessages(roomId);
    
    const state: GameState = { room: room!, players, messages };
    const payload = JSON.stringify({
      type: WS_EVENTS.STATE_UPDATE,
      state
    });

    roomClients.get(roomId)!.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  }

  return httpServer;
}
