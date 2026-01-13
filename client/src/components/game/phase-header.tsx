import { Room } from "@shared/schema";
import { cn } from "@/lib/utils";
import { Clock, Sun, Moon, AlertTriangle } from "lucide-react";

interface PhaseHeaderProps {
  room: Room;
}

export function PhaseHeader({ room }: PhaseHeaderProps) {
  const isNight = room.status === 'night';
  const isWaiting = room.status === 'waiting';
  
  return (
    <div className="w-full mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 panel-border p-4 bg-black/20 backdrop-blur-sm">
        
        {/* Day/Time Info */}
        <div className="flex items-center gap-4">
          <div className={cn(
            "w-12 h-12 flex items-center justify-center rounded-full border-2",
            isNight ? "border-destructive text-destructive bg-destructive/10" : "border-primary text-primary bg-primary/10"
          )}>
            {isNight ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
          </div>
          
          <div>
            <h2 className="text-2xl font-display font-bold text-foreground">
              {isWaiting ? "PRE-FLIGHT CHECK" : `DAY CYCLE ${room.dayCount}`}
            </h2>
            <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
              <Clock className="w-3 h-3" />
              <span>
                STATUS: <span className={isNight ? "text-destructive animate-pulse" : "text-primary"}>
                  {room.status.toUpperCase().replace('_', ' ')}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Countdown / Warning */}
        <div className="flex items-center gap-3 bg-background/50 px-4 py-2 rounded border border-white/5">
          <div className="text-right">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-0.5">Time Until Self-Destruct</p>
            <p className="text-xl font-mono font-bold text-destructive text-shadow-danger">
              {Math.max(0, 8 - room.dayCount)} DAYS
            </p>
          </div>
          <AlertTriangle className="w-8 h-8 text-destructive animate-pulse" />
        </div>
      </div>
    </div>
  );
}
