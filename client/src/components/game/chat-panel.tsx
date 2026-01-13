import { Message } from "@shared/schema";
import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, Terminal } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ChatPanelProps {
  messages: Message[];
  onSend: (content: string) => void;
  className?: string;
}

export function ChatPanel({ messages, onSend, className }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSend(input);
    setInput("");
  };

  return (
    <div className={cn("flex flex-col h-full border-l border-white/10 bg-black/40 backdrop-blur-md", className)}>
      <div className="p-3 border-b border-white/10 bg-white/5 flex items-center gap-2">
        <Terminal className="w-4 h-4 text-primary" />
        <h3 className="font-display text-sm font-bold tracking-widest text-primary">COMMS LINK</h3>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-sm scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent"
      >
        {messages.length === 0 && (
          <div className="text-center text-muted-foreground text-xs py-8 italic opacity-50">
            Link established. Channel clear.
          </div>
        )}
        
        {messages.map((msg) => (
          <div key={msg.id} className="flex flex-col gap-1">
            {!msg.playerId ? (
              // System Message
              <div className="text-xs text-primary/70 border-l-2 border-primary/50 pl-2 py-1 my-1 bg-primary/5">
                <span className="font-bold">SYSTEM:</span> {msg.content}
              </div>
            ) : (
              // Player Message
              <div className="bg-white/5 p-2 rounded-sm rounded-tl-none border border-white/5">
                <span className="text-xs text-muted-foreground block mb-1 opacity-70">
                  {/* In a real app we'd map playerId to username, assuming msg.player joined */}
                  CREW MEMBER #{msg.playerId}
                </span>
                <p className="text-foreground break-words">{msg.content}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 border-t border-white/10 flex gap-2">
        <Input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Transmit message..."
          className="bg-black/20 border-white/10 focus-visible:ring-primary/50"
        />
        <Button size="icon" type="submit" variant="secondary" className="border-white/10 hover:bg-primary hover:text-primary-foreground hover:border-primary">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
