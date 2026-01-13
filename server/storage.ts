import { db } from "./db";
import { eq, and } from "drizzle-orm";
import { 
  users, rooms, players, messages, votes,
  type User, type InsertUser, type Room, type Player, type Message, type Vote
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Room
  createRoom(hostId: number): Promise<Room>;
  getRoom(id: number): Promise<Room | undefined>;
  getRoomByCode(code: string): Promise<Room | undefined>;
  updateRoomStatus(id: number, status: string): Promise<Room>;
  incrementDay(id: number): Promise<Room>;

  // Player
  addPlayer(roomId: number, userId: number, username: string): Promise<Player>;
  getPlayer(userId: number, roomId: number): Promise<Player | undefined>;
  getPlayers(roomId: number): Promise<Player[]>;
  updatePlayerRole(id: number, role: string): Promise<Player>;
  setPlayerAlive(id: number, isAlive: boolean): Promise<Player>;
  
  // Message
  addMessage(roomId: number, playerId: number | null, content: string): Promise<Message>;
  getMessages(roomId: number): Promise<Message[]>;

  // Vote
  castVote(roomId: number, day: number, voterId: number, targetId: number | null): Promise<Vote>;
  getVotes(roomId: number, day: number): Promise<Vote[]>;
  clearVotes(roomId: number, day: number): Promise<void>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
  }

  // User
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Room
  async createRoom(hostId: number): Promise<Room> {
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    const [room] = await db.insert(rooms).values({
      hostId,
      code,
      status: 'waiting',
      dayCount: 1
    }).returning();
    return room;
  }

  async getRoom(id: number): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, id));
    return room;
  }

  async getRoomByCode(code: string): Promise<Room | undefined> {
    const [room] = await db.select().from(rooms).where(eq(rooms.code, code));
    return room;
  }

  async updateRoomStatus(id: number, status: string): Promise<Room> {
    const [room] = await db.update(rooms)
      .set({ status })
      .where(eq(rooms.id, id))
      .returning();
    return room;
  }

  async incrementDay(id: number): Promise<Room> {
    // This needs to be careful, Drizzle update with sql increment
    // Simpler: fetch, increment, update for MVP
    const room = await this.getRoom(id);
    if (!room) throw new Error("Room not found");
    const [updated] = await db.update(rooms)
      .set({ dayCount: room.dayCount + 1 })
      .where(eq(rooms.id, id))
      .returning();
    return updated;
  }

  // Player
  async addPlayer(roomId: number, userId: number, username: string): Promise<Player> {
    // Check if player already exists
    const existing = await this.getPlayer(userId, roomId);
    if (existing) return existing;

    const [player] = await db.insert(players).values({
      roomId,
      userId,
      username,
      isAlive: true,
      isReady: false
    }).returning();
    return player;
  }

  async getPlayer(userId: number, roomId: number): Promise<Player | undefined> {
    const [player] = await db.select().from(players).where(
      and(eq(players.userId, userId), eq(players.roomId, roomId))
    );
    return player;
  }

  async getPlayers(roomId: number): Promise<Player[]> {
    return await db.select().from(players).where(eq(players.roomId, roomId));
  }

  async updatePlayerRole(id: number, role: string): Promise<Player> {
    const [player] = await db.update(players)
      .set({ role })
      .where(eq(players.id, id))
      .returning();
    return player;
  }

  async setPlayerAlive(id: number, isAlive: boolean): Promise<Player> {
    const [player] = await db.update(players)
      .set({ isAlive })
      .where(eq(players.id, id))
      .returning();
    return player;
  }

  // Message
  async addMessage(roomId: number, playerId: number | null, content: string): Promise<Message> {
    const [message] = await db.insert(messages).values({
      roomId,
      playerId,
      content
    }).returning();
    return message;
  }

  async getMessages(roomId: number): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.roomId, roomId))
      .orderBy(messages.createdAt);
  }

  // Vote
  async castVote(roomId: number, day: number, voterId: number, targetId: number | null): Promise<Vote> {
    // Remove previous vote for this day if any
    await db.delete(votes).where(
      and(
        eq(votes.roomId, roomId),
        eq(votes.day, day),
        eq(votes.voterId, voterId)
      )
    );
    
    const [vote] = await db.insert(votes).values({
      roomId,
      day,
      voterId,
      targetId
    }).returning();
    return vote;
  }

  async getVotes(roomId: number, day: number): Promise<Vote[]> {
    return await db.select().from(votes).where(
      and(eq(votes.roomId, roomId), eq(votes.day, day))
    );
  }

  async clearVotes(roomId: number, day: number): Promise<void> {
    await db.delete(votes).where(
      and(eq(votes.roomId, roomId), eq(votes.day, day))
    );
  }
}

export const storage = new DatabaseStorage();
