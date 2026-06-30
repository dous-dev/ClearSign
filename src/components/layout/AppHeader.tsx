import { Shield, Sparkles } from "lucide-react";

export function AppHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-6">
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
          <Shield className="h-4 w-4 text-primary" />
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-base font-bold text-foreground">ClearSign</span>
          <span className="text-base font-bold text-primary">AI</span>
        </div>
      </div>

      {/* Center tagline */}
      <div className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground">
        <Sparkles className="h-3 w-3 text-primary" />
        <span>Twój AI-asystent do umów prawnych</span>
      </div>

      {/* Privacy badge */}
      <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1">
        <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs text-emerald-400 font-medium">Prywatne &amp; Bezpieczne</span>
      </div>
    </header>
  );
}
