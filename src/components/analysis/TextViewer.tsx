"use client";

import { useEffect, useRef, useMemo } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TextViewerProps {
  text: string;
  activeQuote: string | null;
}

interface TextSegment {
  content: string;
  isMatch: boolean;
  id: string;
}

function buildSegments(text: string, quote: string | null): TextSegment[] {
  if (!quote || quote.trim() === "") {
    return [{ content: text, isMatch: false, id: "full" }];
  }

  // Try exact match first, then case-insensitive
  const searchStr = quote.trim();
  const idx = text.indexOf(searchStr);
  const matchStart = idx >= 0 ? idx : text.toLowerCase().indexOf(searchStr.toLowerCase());

  if (matchStart === -1) {
    // Quote not found verbatim — highlight the longest matching substring
    return [{ content: text, isMatch: false, id: "full" }];
  }

  const matchEnd = matchStart + searchStr.length;

  return [
    { content: text.slice(0, matchStart), isMatch: false, id: "before" },
    { content: text.slice(matchStart, matchEnd), isMatch: true, id: "match" },
    { content: text.slice(matchEnd), isMatch: false, id: "after" },
  ];
}

export function TextViewer({ text, activeQuote }: TextViewerProps) {
  const highlightRef = useRef<HTMLMarkElement>(null);
  const segments = useMemo(() => buildSegments(text, activeQuote), [text, activeQuote]);

  useEffect(() => {
    if (activeQuote && highlightRef.current) {
      // Small delay so the DOM has painted before scrolling
      const timer = setTimeout(() => {
        highlightRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [activeQuote]);

  if (!text) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground opacity-50">Brak tekstu dokumentu.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-6">
        <pre
          className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-muted-foreground"
          aria-label="Tekst dokumentu"
        >
          {segments.map((seg) =>
            seg.isMatch ? (
              <mark
                key={seg.id}
                ref={highlightRef}
                className="bg-amber-400/30 text-amber-200 rounded px-0.5 ring-2 ring-amber-400/60 ring-offset-1 ring-offset-background"
              >
                {seg.content}
              </mark>
            ) : (
              <span key={seg.id}>{seg.content}</span>
            )
          )}
        </pre>
      </div>
    </ScrollArea>
  );
}
