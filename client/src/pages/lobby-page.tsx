import { useState } from "react";
import { useCreateRoom, useJoinRoom, useLogout, useUser } from "@/hooks/use-auth"; // Note: actually these are in hooks/use-game and hooks/use-auth, adjusting imports below
import { useUser as useUserHook, useLogout as useLogoutHook } from "@/hooks/use-auth";
import { useCreateRoom as useCreateRoomHook, useJoinRoom as useJoinRoomHook } from "@/hooks/use-game";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Rocket, Users, LogOut, TerminalSquare } from "lucide-react";
import { motion } from "framer-motion";

export default function LobbyPage() {
  const { data: user } = useUserHook();
  const logout = useLogoutHook();
  const createRoom = useCreateRoomHook();
  const joinRoom = useJoinRoomHook();
  const [roomCode, setRoomCode] = useState("");

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background p-4 flex flex-col items-center justify-center relative">
      {/* Decorative Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      
      <div className="w-full max-w-4xl relative z-10 grid gap-8 md:grid-cols-2">
        
        {/* Header / Profile Section */}
        <div className="md:col-span-2 flex justify-between items-center bg-card/50 border border-white/10 p-6 rounded-lg backdrop-blur-sm">
          <div>
            <h1 className="text-2xl font-display font-bold text-primary tracking-widest">COMMAND DECK</h1>
            <p className="text-muted-foreground font-mono">Welcome back, Officer {user.username}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => logout.mutate()}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        {/* Create Room */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full bg-black/40 border-primary/20 hover:border-primary/50 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-xl">
                <Rocket className="w-6 h-6 text-primary" />
                INITIATE MISSION
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Start a new simulation. You will be assigned as the Mission Commander (Host).
              </p>
              <div className="p-4 bg-primary/5 border border-primary/10 rounded-md font-mono text-xs text-primary/80">
                WARNING: The Infected protocol will be active. Trust no one.
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full" 
                size="lg" 
                onClick={() => createRoom.mutate()}
                disabled={createRoom.isPending}
              >
                {createRoom.isPending ? "INITIALIZING..." : "CREATE LOBBY"}
              </Button>
            </CardFooter>
          </Card>
        </motion.div>

        {/* Join Room */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full bg-black/40 border-white/10 hover:border-white/30 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-display text-xl">
                <Users className="w-6 h-6 text-white" />
                JOIN SQUAD
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Enter a 4-digit mission code to join an existing crew.
              </p>
              <div className="space-y-2">
                <div className="relative">
                  <TerminalSquare className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                  <Input 
                    placeholder="ENTER CODE" 
                    className="pl-10 text-center uppercase tracking-[0.5em] text-lg font-bold font-mono h-12 border-white/20 bg-black/50"
                    maxLength={4}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                variant="secondary" 
                className="w-full" 
                size="lg"
                onClick={() => joinRoom.mutate(roomCode)}
                disabled={joinRoom.isPending || roomCode.length !== 4}
              >
                {joinRoom.isPending ? "CONNECTING..." : "JOIN MISSION"}
              </Button>
            </CardFooter>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}
