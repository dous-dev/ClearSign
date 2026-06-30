"use client";

import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  BadgeDollarSign,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowLeftToLine,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { AnalysisResult, RedFlag, HiddenCost, Pro } from "@/types/database";

interface AnalysisPanelProps {
  result: AnalysisResult;
  fileName: string;
  onQuoteSelect: (quote: string) => void;
}

const riskLevelConfig = {
  low: { label: "Niskie ryzyko", variant: "success" as const, icon: ShieldCheck },
  medium: { label: "Średnie ryzyko", variant: "warning" as const, icon: AlertTriangle },
  high: { label: "Wysokie ryzyko", variant: "destructive" as const, icon: ShieldAlert },
  critical: { label: "Krytyczne ryzyko", variant: "destructive" as const, icon: ShieldAlert },
};

const severityConfig = {
  low: { label: "Niskie", variant: "outline" as const },
  medium: { label: "Średnie", variant: "warning" as const },
  high: { label: "Wysokie", variant: "destructive" as const },
  critical: { label: "Krytyczne", variant: "destructive" as const },
};

function CollapsibleCard({
  title,
  children,
  defaultOpen = true,
  count,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  count?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-accent/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">{title}</span>
          {count !== undefined && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">
              {count}
            </span>
          )}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
      {open && <div className="px-5 pb-5 pt-1 space-y-3">{children}</div>}
    </div>
  );
}

function RedFlagCard({
  flag,
  onQuoteSelect,
}: {
  flag: RedFlag;
  onQuoteSelect: (quote: string) => void;
}) {
  const severity = severityConfig[flag.severity];

  return (
    <div className="rounded-lg border border-danger-500/20 bg-danger-500/5 p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 text-danger-400 mt-0.5 shrink-0" />
          <p className="text-sm font-semibold text-foreground">{flag.title}</p>
        </div>
        <Badge variant={severity.variant}>{severity.label}</Badge>
      </div>

      <p className="text-sm text-muted-foreground leading-relaxed pl-6">{flag.description}</p>

      {flag.quote && flag.quote.trim() !== "" && (
        <button
          onClick={() => onQuoteSelect(flag.quote)}
          className="flex items-center gap-1.5 pl-6 text-xs text-amber-400 hover:text-amber-300 transition-colors group"
          title="Przejdź do tego fragmentu w dokumencie"
        >
          <ArrowLeftToLine className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Znajdź w dokumencie
        </button>
      )}

      {flag.recommendation && (
        <div className="ml-6 rounded-md bg-amber-500/10 border border-amber-500/20 px-3 py-2">
          <p className="text-xs text-amber-400 font-medium">Rekomendacja:</p>
          <p className="text-xs text-muted-foreground mt-0.5">{flag.recommendation}</p>
        </div>
      )}
    </div>
  );
}

function HiddenCostCard({
  cost,
  onQuoteSelect,
}: {
  cost: HiddenCost;
  onQuoteSelect: (quote: string) => void;
}) {
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
      <div className="flex items-start gap-2.5">
        <BadgeDollarSign className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-foreground">{cost.title}</p>
          <p className="text-xs text-amber-400 mt-0.5">{cost.estimated_impact}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed pl-6">{cost.description}</p>

      {cost.quote && cost.quote.trim() !== "" && (
        <button
          onClick={() => onQuoteSelect(cost.quote)}
          className="flex items-center gap-1.5 pl-6 text-xs text-amber-400 hover:text-amber-300 transition-colors group"
          title="Przejdź do tego fragmentu w dokumencie"
        >
          <ArrowLeftToLine className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          Znajdź w dokumencie
        </button>
      )}
    </div>
  );
}

function ProCard({ pro }: { pro: Pro }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
      <ShieldCheck className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
      <div>
        <p className="text-sm font-semibold text-foreground">{pro.title}</p>
        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{pro.description}</p>
      </div>
    </div>
  );
}

export function AnalysisPanel({ result, fileName, onQuoteSelect }: AnalysisPanelProps) {
  const riskConfig = riskLevelConfig[result.overall_risk_level];
  const RiskIcon = riskConfig.icon;

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-5">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-xs font-medium text-primary uppercase tracking-wider">
                  Analiza AI
                </span>
              </div>
              <h2 className="text-lg font-bold text-foreground leading-snug">{fileName}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{result.document_type}</p>
            </div>
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3 py-2 shrink-0",
                result.overall_risk_level === "low" &&
                  "bg-emerald-500/10 border border-emerald-500/20",
                result.overall_risk_level === "medium" &&
                  "bg-amber-500/10 border border-amber-500/20",
                (result.overall_risk_level === "high" ||
                  result.overall_risk_level === "critical") &&
                  "bg-danger-500/10 border border-danger-500/20"
              )}
            >
              <RiskIcon
                className={cn(
                  "h-4 w-4",
                  result.overall_risk_level === "low" && "text-emerald-400",
                  result.overall_risk_level === "medium" && "text-amber-400",
                  (result.overall_risk_level === "high" ||
                    result.overall_risk_level === "critical") &&
                    "text-danger-400"
                )}
              />
              <span
                className={cn(
                  "text-xs font-semibold",
                  result.overall_risk_level === "low" && "text-emerald-400",
                  result.overall_risk_level === "medium" && "text-amber-400",
                  (result.overall_risk_level === "high" ||
                    result.overall_risk_level === "critical") &&
                    "text-danger-400"
                )}
              >
                {riskConfig.label}
              </span>
            </div>
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-secondary p-3 text-center">
              <p className="text-lg font-bold text-danger-400">{result.red_flags.length}</p>
              <p className="text-xs text-muted-foreground">Red Flags</p>
            </div>
            <div className="rounded-lg bg-secondary p-3 text-center">
              <p className="text-lg font-bold text-amber-400">{result.hidden_costs.length}</p>
              <p className="text-xs text-muted-foreground">Ukryte koszty</p>
            </div>
            <div className="rounded-lg bg-secondary p-3 text-center">
              <p className="text-lg font-bold text-emerald-400">{result.pros.length}</p>
              <p className="text-xs text-muted-foreground">Zalety</p>
            </div>
          </div>
        </div>

        {/* Summary */}
        <CollapsibleCard title="Podsumowanie" defaultOpen>
          <p className="text-sm text-muted-foreground leading-relaxed">{result.summary}</p>
        </CollapsibleCard>

        {/* Red Flags */}
        {result.red_flags.length > 0 && (
          <CollapsibleCard
            title="Red Flags – Niebezpieczne klauzule"
            count={result.red_flags.length}
            defaultOpen
          >
            {result.red_flags.map((flag, i) => (
              <RedFlagCard key={i} flag={flag} onQuoteSelect={onQuoteSelect} />
            ))}
          </CollapsibleCard>
        )}

        {/* Hidden Costs */}
        {result.hidden_costs.length > 0 && (
          <CollapsibleCard
            title="Ukryte koszty"
            count={result.hidden_costs.length}
            defaultOpen
          >
            {result.hidden_costs.map((cost, i) => (
              <HiddenCostCard key={i} cost={cost} onQuoteSelect={onQuoteSelect} />
            ))}
          </CollapsibleCard>
        )}

        {/* Pros */}
        {result.pros.length > 0 && (
          <CollapsibleCard title="Zalety umowy" count={result.pros.length} defaultOpen={false}>
            {result.pros.map((pro, i) => (
              <ProCard key={i} pro={pro} />
            ))}
          </CollapsibleCard>
        )}

        {/* Recommended actions */}
        {result.recommended_actions.length > 0 && (
          <CollapsibleCard title="Zalecane działania" defaultOpen>
            <ol className="space-y-2">
              {result.recommended_actions.map((action, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold mt-0.5">
                    {i + 1}
                  </span>
                  {action}
                </li>
              ))}
            </ol>
          </CollapsibleCard>
        )}

        <p className="text-center text-xs text-muted-foreground/50 pb-2">
          Analiza wykonana {new Date(result.analyzed_at).toLocaleString("pl-PL")} · Nie stanowi
          porady prawnej
        </p>
      </div>
    </ScrollArea>
  );
}
