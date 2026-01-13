import { useEffect } from "react";
import { useRoute } from "wouter";
import { useRoom, useGameSocket, useStartGame, useVote, useAction } from "@/hooks/use-game";
import { useUser } from "@/hooks/use-auth";
import { GameLayout } from "@/components/game/game-layout";
import { PhaseHeader } from "@/components/game/phase-header";
import { PlayerCard } from "@/components/game/player-card";
import { ChatPanel } from "@/components/game/chat-panel";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle, Play } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function GamePage() {
  const [match, params] = useRoute("/game/:id");
  const roomId = parseInt(params?.id || "0");
  
  const { data: user } = useUser();
  const { data: gameState, isLoading, error } = useRoom(roomId);
  const { isConnected, sendMessage } = useGameSocket(roomId);
  
  const startGame = useStartGame(roomId);
  const vote = useVote(roomId);
  const action = useAction(roomId);
  const { toast } = useToast();

  // Redirect if not loaded
  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-primary">
        <Loader2 className="w-10 h-10 animate-spin" />
        <span className="ml-4 font-mono tracking-widest animate-pulse">ESTABLISHING UPLINK...</span>
      </div>
    );
  }

  if (error || !gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <AlertCircle className="w-16 h-16 text-destructive mx-auto" />
          <h2 className="text-2xl font-bold text-destructive">SIGNAL LOST</h2>
          <p className="text-muted-foreground">Unable to connect to room coordinates.</p>
          <Button onClick={() => window.location.href = '/'}>RETURN TO LOBBY</Button>
        </div>
      </div>
    );
  }

  const { room, players, messages } = gameState;
  const isHost = room.hostId === user.id;
  const myPlayer = players.find(p => p.userId === user.id);
  const isNight = room.status === 'night';
  const isDayVoting = room.status === 'day_voting';
  const isWaiting = room.status === 'waiting';

  // Determine if I can act
  // Logic: 
  // - Day Voting: Alive humans can vote
  // - Night: Alive Infected can attack (assuming simple role)
  // Simplified for this MVP:
  const canVote = isDayVoting && myPlayer?.isAlive;
  const canAttack = isNight && myPlayer?.role === 'infected' && myPlayer?.isAlive;

  const handleAction = (targetId: number) => {
    if (canVote) {
      vote.mutate(targetId);
      toast({ title: "Vote Cast", description: "Your vote has been recorded." });
    } else if (canAttack) {
      action.mutate({ targetId, action: 'attack' });
      toast({ title: "Target Locked", description: "Attack sequence initiated." });
    }
  };

  const handleSkipVote = () => {
    if (canVote) {
      vote.mutate(null);
      toast({ title: "Vote Skipped", description: "You abstained from voting." });
    }
  };

  const handleStartGame = () => {
    startGame.mutate();
  };

  return (
    <GameLayout phase={room.status} className="h-screen max-h-screen flex flex-col">
      {/* Top Bar */}
      <PhaseHeader room={room} />

      {/* Main Content Area - Grid + Chat Sidebar */}
      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        
        {/* Left: Game Board */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          
          {/* Waiting Room Overlay */}
          {isWaiting ? (
            <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-white/20 rounded-lg bg-black/20 p-8 text-center space-y-6">
              <div>
                <h3 className="text-3xl font-display font-bold tracking-widest text-primary mb-2">WAITING FOR CREW</h3>
                <p className="text-muted-foreground font-mono">ROOM CODE: <span className="text-white text-xl mx-2 font-bold tracking-widest">{room.code}</span></p>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 w-full max-w-3xl">
                {players.map(p => (
                  <div key={p.id} className="p-3 bg-white/5 border border-white/10 rounded text-center">
                    <div className="w-2 h-2 rounded-full bg-green-500 mx-auto mb-2 shadow-[0_0_5px_lime]" />
                    <span className="font-mono text-sm truncate block">{p.username}</span>
                  </div>
                ))}
                {/* Placeholders */}
                {Array.from({ length: Math.max(0, 8 - players.length) }).map((_, i) => (
                  <div key={`ph-${i}`} className="p-3 border border-dashed border-white/5 rounded flex items-center justify-center opacity-30">
                    <span className="text-xs font-mono">EMPTY SLOT</span>
                  </div>
                ))}
              </div>

              {isHost && (
                <div className="pt-8">
                  <Button 
                    size="lg" 
                    className="animate-pulse shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                    onClick={handleStartGame}
                    disabled={players.length < 3 || startGame.isPending}
                  >
                    <Play className="w-5 h-5 mr-2" />
                    INITIATE LAUNCH
                  </Button>
                  {players.length < 3 && (
                    <p className="text-destructive text-xs mt-2 font-mono">MINIMUM 3 PLAYERS REQUIRED</p>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Active Game Grid */
            <div className="flex-1 overflow-y-auto pr-2">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {players.map((player) => (
                  <PlayerCard
                    key={player.id}
                    player={player}
                    isMe={player.userId === user.id}
                    canAct={
                      (canVote && player.isAlive && player.userId !== user.id) || 
                      (canAttack && player.isAlive && player.role !== 'infected')
                    }
                    actionLabel={canVote ? "VOTE" : canAttack ? "ATTACK" : ""}
                    onAction={() => handleAction(player.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Action Bar (Bottom) */}
          {!isWaiting && (
            <div className="min-h-[80px] border-t border-white/10 bg-black/40 backdrop-blur p-4 flex items-center justify-between">
              <div className="text-sm font-mono text-muted-foreground">
                 ROLE: <span className={cn("font-bold", myPlayer?.role === 'infected' ? "text-destructive" : "text-primary")}>{myPlayer?.role?.toUpperCase()}</span>
                 <span className="mx-2">|</span>
                 STATUS: <span className={myPlayer?.isAlive ? "text-green-500" : "text-red-500"}>{myPlayer?.isAlive ? "ALIVE" : "DECEASED"}</span>
              </div>

              <div className="flex gap-4">
                {canVote && (
                  <Button variant="outline" onClick={handleSkipVote} className="border-white/20 text-muted-foreground hover:text-white">
                    SKIP VOTE
                  </Button>
                )}
                <div className="text-xs text-right text-muted-foreground">
                  <p>SYSTEM STATUS</p>
                  <p className={isConnected ? "text-green-500" : "text-red-500"}>
                    {isConnected ? "CONNECTED" : "OFFLINE"}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Chat */}
        <div className="w-80 hidden md:block h-full">
          <ChatPanel 
            messages={messages} 
            onSend={sendMessage} 
            className="h-full rounded-lg border border-white/10 overflow-hidden"
          />
        </div>
      </div>
    </GameLayout>
  );
}
