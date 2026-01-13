import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, WS_EVENTS, type GameState, type Room } from "@shared/routes";
import { useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/use-toast";

// --- REST Hooks ---

export function useCreateRoom() {
  const [, setLocation] = useLocation();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.rooms.create.path, {
        method: api.rooms.create.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create room");
      return await res.json();
    },
    onSuccess: (room: Room) => {
      setLocation(`/game/${room.id}`);
    },
  });
}

export function useJoinRoom() {
  const [, setLocation] = useLocation();
  return useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch(api.rooms.join.path, {
        method: api.rooms.join.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 404) throw new Error("Room not found");
        throw new Error("Failed to join room");
      }
      return await res.json();
    },
    onSuccess: (room: Room) => {
      setLocation(`/game/${room.id}`);
    },
  });
}

export function useRoom(id: number) {
  return useQuery({
    queryKey: [api.rooms.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.rooms.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch room");
      return await res.json();
    },
    // We rely on WS for updates, but keep this for initial load
    staleTime: Infinity, 
  });
}

export function useStartGame(roomId: number) {
  return useMutation({
    mutationFn: async () => {
      const url = buildUrl(api.rooms.startGame.path, { id: roomId });
      const res = await fetch(url, { 
        method: api.rooms.startGame.method,
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to start game");
      return await res.json();
    },
  });
}

export function useVote(roomId: number) {
  return useMutation({
    mutationFn: async (targetId: number | null) => {
      const url = buildUrl(api.rooms.vote.path, { id: roomId });
      const res = await fetch(url, {
        method: api.rooms.vote.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to cast vote");
      return await res.json();
    },
  });
}

export function useAction(roomId: number) {
  return useMutation({
    mutationFn: async ({ targetId, action }: { targetId: number, action: 'attack' | 'heal' | 'scan' }) => {
      const url = buildUrl(api.rooms.action.path, { id: roomId });
      const res = await fetch(url, {
        method: api.rooms.action.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetId, action }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to perform action");
      return await res.json();
    },
  });
}

// --- WebSocket Hook ---

export function useGameSocket(roomId: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const socketRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Determine protocol (ws or wss) based on current page protocol
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws?roomId=${roomId}`;

    const socket = new WebSocket(wsUrl);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("[WS] Connected");
      setIsConnected(true);
    };

    socket.onclose = () => {
      console.log("[WS] Disconnected");
      setIsConnected(false);
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        switch (message.type) {
          case WS_EVENTS.STATE_UPDATE:
            // Update the React Query cache directly with new state
            queryClient.setQueryData([api.rooms.get.path, roomId], message.payload);
            break;
            
          case WS_EVENTS.ERROR:
            toast({
              variant: "destructive",
              title: "Communication Error",
              description: message.payload.message,
            });
            break;
            
          default:
            console.log("Unknown message type:", message.type);
        }
      } catch (e) {
        console.error("[WS] Parse error", e);
      }
    };

    return () => {
      socket.close();
    };
  }, [roomId, queryClient, toast]);

  const sendMessage = (content: string) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: WS_EVENTS.CHAT_MESSAGE,
        payload: { content }
      }));
    }
  };

  return { isConnected, sendMessage };
}
