"use client";

import { FileText, Download } from "lucide-react";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";

// PdfViewer uses browser-only APIs (canvas, pdfjs worker) — load client-side only
const PdfViewer = dynamic(
  () => import("@/components/analysis/PdfViewer").then((m) => m.PdfViewer),
  { ssr: false }
);

interface PdfPanelProps {
  file: File | null;
  fileName?: string;
  activeQuote?: string | null;
}

export function PdfPanel({ file, fileName, activeQuote }: PdfPanelProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleDownload = () => {
    if (!objectUrl || !fileName) return;
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = fileName;
    a.click();
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium text-foreground truncate">
            {fileName ?? "Dokument"}
          </span>
        </div>
        {file && (
          <Button variant="ghost" size="icon" onClick={handleDownload} title="Pobierz PDF">
            <Download className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* PDF Viewer with highlight support */}
      <div className="flex-1 overflow-hidden">
        <PdfViewer file={file} activeQuote={activeQuote ?? null} />
      </div>
    </div>
  );
}
