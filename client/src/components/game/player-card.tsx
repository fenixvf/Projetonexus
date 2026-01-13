import { Player } from "@shared/schema";
import { cn } from "@/lib/utils";
import { User, Skull, Ghost, HeartPulse, ScanEye, Shield } from "lucide-react";
import { motion } from "framer-motion";

interface PlayerCardProps {
  player: Player;
  isMe: boolean;
  onAction?: () => void;
  actionLabel?: string;
  canAct: boolean;
}

export function PlayerCard({ player, isMe, onAction, actionLabel, canAct }: PlayerCardProps) {
  const isDead = !player.isAlive;
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "relative group p-4 rounded-sm border transition-all duration-300",
        "flex flex-col items-center justify-between gap-3 min-h-[160px]",
        // Alive State
        !isDead && "bg-card/40 border-primary/20 hover:border-primary/60 hover:bg-card/60 hover:shadow-[0_0_15px_rgba(6,182,212,0.15)]",
        // Dead State
        isDead && "bg-destructive/5 border-destructive/20 opacity-60 grayscale-[0.8]",
        // Actionable State
        canAct && !isDead && "cursor-pointer ring-1 ring-primary ring-offset-2 ring-offset-background",
        // Self State
        isMe && "border-primary/80 bg-primary/5"
      )}
      onClick={() => canAct && onAction?.()}
    >
      {/* Status Indicators */}
      <div className="absolute top-2 right-2 flex gap-1">
        {isMe && (
          <span className="bg-primary/20 text-primary text-[10px] px-1.5 py-0.5 rounded-xs uppercase font-bold tracking-wider">
            YOU
          </span>
        )}
      </div>

      {/* Avatar Icon */}
      <div className={cn(
        "w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all duration-500",
        isDead ? "border-destructive/30 bg-destructive/10" : "border-primary/30 bg-primary/10 group-hover:border-primary group-hover:shadow-[0_0_10px_rgba(6,182,212,0.3)]"
      )}>
        {isDead ? (
          <Skull className="w-8 h-8 text-destructive/60" />
        ) : (
          <User className="w-8 h-8 text-primary/80 group-hover:text-primary" />
        )}
      </div>

      {/* Info */}
      <div className="text-center w-full">
        <h3 className={cn(
          "font-display font-bold tracking-wide truncate max-w-full text-sm md:text-base",
          isDead ? "text-destructive line-through decoration-destructive/50" : "text-foreground"
        )}>
          {player.username}
        </h3>
        
        {/* Role Reveal (only visible if dead or game over usually, but here based on props/context) */}
        {player.role && isMe && (
           <p className="text-xs text-muted-foreground mt-1 font-mono uppercase tracking-widest">
             Role: <span className="text-primary">{player.role}</span>
           </p>
        )}
      </div>

      {/* Action Overlay */}
      {canAct && !isDead && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-[1px] rounded-sm">
          <span className="text-primary font-bold tracking-widest uppercase text-sm border border-primary px-3 py-1 bg-black/50">
            {actionLabel || "SELECT"}
          </span>
        </div>
      )}
    </motion.div>
  );
}
