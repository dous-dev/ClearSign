import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "destructive" | "outline" | "success" | "warning";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
        {
          "bg-primary/20 text-primary border border-primary/30": variant === "default",
          "bg-secondary text-secondary-foreground": variant === "secondary",
          "bg-danger-500/20 text-danger-400 border border-danger-500/30": variant === "destructive",
          "border border-border text-muted-foreground": variant === "outline",
          "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30": variant === "success",
          "bg-amber-500/20 text-amber-400 border border-amber-500/30": variant === "warning",
        },
        className
      )}
      {...props}
    />
  );
}
