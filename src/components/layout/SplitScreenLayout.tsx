"use client";

import { useState, useCallback, useTransition } from "react";
import { X, RotateCcw } from "lucide-react";
import { FileUploader, type UploadState } from "@/components/upload/FileUploader";
import { PdfPanel } from "@/components/analysis/PdfPanel";
import { AnalysisPanel } from "@/components/analysis/AnalysisPanel";
import { Button } from "@/components/ui/button";
import type { AnalysisResult } from "@/types/database";

type AppView = "upload" | "split";

export function SplitScreenLayout() {
  const [view, setView] = useState<AppView>("upload");
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const simulateProgress = (start: number, end: number, duration: number): Promise<void> => {
    return new Promise((resolve) => {
      const steps = 20;
      const stepSize = (end - start) / steps;
      const stepDuration = duration / steps;
      let current = start;
      const interval = setInterval(() => {
        current += stepSize;
        setProgress(Math.round(current));
        if (current >= end) {
          clearInterval(interval);
          resolve();
        }
      }, stepDuration);
    });
  };

  const handleFileReady = useCallback(async (file: File) => {
    setCurrentFile(file);
    setErrorMessage(undefined);
    setActiveQuote(null);
    setUploadState("uploading");
    setProgress(0);

    try {
      await simulateProgress(0, 30, 600);
      setUploadState("processing");

      const formData = new FormData();
      formData.append("pdf", file);

      const progressPromise = simulateProgress(30, 85, 4000);
      const { analyzeDocument } = await import("@/app/actions/analyzeDocument");
      const [result] = await Promise.all([analyzeDocument(formData), progressPromise]);

      await simulateProgress(85, 100, 400);
      setProgress(100);

      if (result.error) {
        setErrorMessage(result.error);
        setUploadState("error");
        return;
      }

      startTransition(() => {
        setAnalysisResult(result.data ?? null);
        setView("split");
        setUploadState("idle");
      });
    } catch {
      setErrorMessage("Wystąpił nieoczekiwany błąd. Spróbuj ponownie.");
      setUploadState("error");
    }
  }, []);

  const handleQuoteSelect = useCallback((quote: string) => {
    // Clear first to re-trigger the scroll effect even if the same quote is clicked twice
    setActiveQuote(null);
    requestAnimationFrame(() => setActiveQuote(quote));
  }, []);

  const handleReset = useCallback(() => {
    setView("upload");
    setCurrentFile(null);
    setAnalysisResult(null);
    setActiveQuote(null);
    setUploadState("idle");
    setProgress(0);
    setErrorMessage(undefined);
  }, []);

  // ── Upload View ────────────────────────────────────────────────────────────
  if (view === "upload") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-3xl space-y-8">
          <div className="text-center space-y-3">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Zrozum swoją umowę{" "}
              <span className="text-primary">zanim ją podpiszesz</span>
            </h1>
            <p className="text-muted-foreground text-base max-w-xl mx-auto leading-relaxed">
              Prześlij PDF z umową najmu, o pracę lub inną. Sztuczna inteligencja wyjaśni ją
              prostym językiem i wskaże niebezpieczne klauzule.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {[
              "🔍 Red Flags w klauzulach",
              "💰 Ukryte koszty",
              "✅ Zalety umowy",
              "📋 Zalecane działania",
              "🔒 Twoje dane są bezpieczne",
            ].map((feature) => (
              <span
                key={feature}
                className="rounded-full border border-border bg-secondary px-3 py-1 text-xs text-muted-foreground"
              >
                {feature}
              </span>
            ))}
          </div>

          <FileUploader
            onFileReady={handleFileReady}
            uploadState={uploadState}
            progress={progress}
            errorMessage={errorMessage}
          />
        </div>
      </div>
    );
  }

  // ── Split Screen View ──────────────────────────────────────────────────────
  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Left Panel – PDF Viewer + Text Viewer */}
      <div className="flex w-1/2 flex-col border-r border-border overflow-hidden">
        <PdfPanel
          file={currentFile}
          fileName={currentFile?.name}
          activeQuote={activeQuote}
        />
      </div>

      {/* Divider */}
      <div className="relative flex items-center justify-center w-0">
        <div className="absolute z-10 flex h-8 w-3 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-card shadow-lg">
          <div className="flex gap-px">
            <div className="h-3 w-px bg-muted-foreground/40 rounded-full" />
            <div className="h-3 w-px bg-muted-foreground/40 rounded-full" />
          </div>
        </div>
      </div>

      {/* Right Panel – AI Analysis */}
      <div className="flex w-1/2 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
          <span className="text-sm font-semibold text-foreground">Wyniki analizy</span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              Nowy dokument
            </Button>
            <Button variant="ghost" size="icon" onClick={handleReset} title="Zamknij">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {analysisResult ? (
            <AnalysisPanel
              result={analysisResult}
              fileName={currentFile?.name ?? "Dokument"}
              onQuoteSelect={handleQuoteSelect}
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-muted-foreground">Brak wyników analizy</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
