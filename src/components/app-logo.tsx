import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export function AppLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-secondary/70 text-primary">
        <span className="font-display text-2xl font-semibold">M</span>
        <Heart
          className="absolute -right-0.5 -top-0.5 size-3.5 fill-accent text-accent"
          aria-hidden="true"
        />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-[1.7rem] font-semibold tracking-tight">
            Meu Cantinho
          </span>
          <span className="mt-1 block text-[0.6rem] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Seu espaço, seu jeito
          </span>
        </span>
      )}
    </div>
  );
}
