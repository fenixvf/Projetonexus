import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface GameLayoutProps {
  children: ReactNode;
  className?: string;
  phase?: string;
}

export function GameLayout({ children, className, phase }: GameLayoutProps) {
  // Add a red overlay effect during night phase
  const isNight = phase === 'night';
  
  return (
    <div className={cn(
      "min-h-screen w-full relative overflow-hidden transition-colors duration-1000",
      "flex flex-col",
      className
    )}>
      {/* Scanline overlay */}
      <div className="fixed inset-0 pointer-events-none z-50 scanline opacity-30" />
      
      {/* Night mode vignette */}
      <div 
        className={cn(
          "fixed inset-0 pointer-events-none z-40 transition-opacity duration-1000 bg-gradient-radial from-transparent to-black/80",
          isNight ? "opacity-100 mix-blend-multiply" : "opacity-0"
        )} 
      />
      
      {/* Ambient background glow */}
      <div 
        className={cn(
          "fixed inset-0 pointer-events-none z-0 transition-opacity duration-1000",
          isNight 
            ? "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-destructive/5 via-background to-background"
            : "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/5 via-background to-background"
        )} 
      />

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col max-w-7xl mx-auto w-full p-4 md:p-6 lg:p-8">
        {children}
      </div>
    </div>
  );
}
