"use client";

import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { Loader2, FileText, AlertCircle } from "lucide-react";

// Use jsdelivr CDN for the worker — avoids Next.js webpack bundling issues with .mjs
const setupWorker = () => {
  if (typeof window === "undefined") return;
  if (pdfjsLib.GlobalWorkerOptions.workerSrc) return;
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
};

// ---------- Types ----------

interface StoredPage {
  pageNum: number;
  overlayCanvas: HTMLCanvasElement;
  textItems: StoredTextItem[];
  viewport: pdfjsLib.PageViewport;
}

interface StoredTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

// ---------- Coordinate helpers ----------

/**
 * Converts a text item's baseline position from PDF user space to canvas pixels.
 * In PDF: y increases upward. In canvas: y increases downward.
 * viewport.transform handles the flip.
 */
function getCanvasCoords(
  item: StoredTextItem,
  viewport: pdfjsLib.PageViewport
): { x: number; y: number; w: number; h: number } {
  const [x, y] = pdfjsLib.Util.applyTransform(
    [item.transform[4], item.transform[5]],
    viewport.transform
  );
  const scale = Math.abs(viewport.transform[0]); // == RENDER_SCALE
  const h = (item.height > 0 ? item.height : Math.abs(item.transform[3])) * scale;
  const w = (item.width > 0 ? item.width : 20) * scale;

  return {
    x,
    y: y - h,  // y is baseline; go up by h to reach top of glyph
    w,
    h,
  };
}

// ---------- Main component ----------

const RENDER_SCALE = 1.5; // canvas resolution multiplier

interface PdfViewerProps {
  file: File | null;
  activeQuote: string | null;
}

export function PdfViewer({ file, activeQuote }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<StoredPage[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // ── Load & render PDF ──────────────────────────────────────────────────────
  useEffect(() => {
    setupWorker();
    if (!file) return;

    setLoading(true);
    setLoadError(null);
    pagesRef.current = [];

    const container = containerRef.current;
    if (container) container.innerHTML = "";

    let cancelled = false;

    const renderAll = async () => {
      try {
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;

        for (let n = 1; n <= pdf.numPages; n++) {
          if (cancelled) break;

          const page = await pdf.getPage(n);
          const viewport = page.getViewport({ scale: RENDER_SCALE });

          // Wrapper — position:relative so the overlay canvas can be absolute
          const wrapper = document.createElement("div");
          wrapper.style.cssText = "position:relative; display:block; margin-bottom:12px;";
          wrapper.dataset.pageNum = String(n);

          // Render canvas (PDF content)
          const renderCanvas = document.createElement("canvas");
          renderCanvas.width = viewport.width;
          renderCanvas.height = viewport.height;
          renderCanvas.style.cssText = "display:block; width:100%; border-radius:2px;";

          // Highlight overlay canvas (transparent, sits on top)
          const overlayCanvas = document.createElement("canvas");
          overlayCanvas.width = viewport.width;
          overlayCanvas.height = viewport.height;
          overlayCanvas.style.cssText =
            "position:absolute; inset:0; width:100%; pointer-events:none;";

          wrapper.appendChild(renderCanvas);
          wrapper.appendChild(overlayCanvas);
          container?.appendChild(wrapper);

          // Render PDF page to canvas
          const ctx = renderCanvas.getContext("2d")!;
          await page.render({ canvasContext: ctx, viewport }).promise;

          if (cancelled) break;

          // Extract text items for quote search
          const textContent = await page.getTextContent();
          const textItems: StoredTextItem[] = textContent.items
            .filter((item): item is pdfjsLib.TextItem => "str" in item)
            .map((item) => ({
              str: item.str,
              transform: item.transform,
              width: item.width,
              height: item.height,
            }));

          pagesRef.current.push({ pageNum: n, overlayCanvas, textItems, viewport });
        }

        if (!cancelled) setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setLoadError("Nie udało się załadować PDF. Sprawdź czy plik nie jest zaszyfrowany.");
          setLoading(false);
        }
      }
    };

    renderAll();
    return () => { cancelled = true; };
  }, [file]);

  // ── Highlight active quote ─────────────────────────────────────────────────
  useEffect(() => {
    // Clear all overlay canvases
    for (const pg of pagesRef.current) {
      const ctx = pg.overlayCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, pg.overlayCanvas.width, pg.overlayCanvas.height);
    }

    if (!activeQuote?.trim()) return;

    console.log("[PdfViewer] Pages loaded:", pagesRef.current.length);
    console.log("[PdfViewer] Searching for quote:", activeQuote.slice(0, 80));

    const normalize = (s: string) =>
      s
        .replace(/\(\.{3}\)/g, " ")   // remove AI ellipsis (...)
        .replace(/\[\.{3}\]/g, " ")   // remove AI ellipsis [...]
        .replace(/\s+/g, " ")
        .replace(/[„""'']/g, '"')
        .trim()
        .toLowerCase();

    const needle = normalize(activeQuote);

    /**
     * Word-window search: splits needle into overlapping N-word groups and
     * returns the first position in haystack where any group is found.
     * This handles cases where pdfjs and pdf-parse extract text slightly differently.
     */
    function findBestMatch(
      n: string,
      h: string
    ): { start: number; length: number } | null {
      const words = n.split(/\s+/).filter((w) => w.length > 2);
      if (words.length === 0) return null;

      // Try windows of decreasing size (6 words → 4 words → 3 words)
      for (let windowSize = Math.min(words.length, 6); windowSize >= 3; windowSize--) {
        for (let i = 0; i <= words.length - windowSize; i++) {
          const phrase = words.slice(i, i + windowSize).join(" ");
          const idx = h.indexOf(phrase);
          if (idx !== -1) {
            // Extend the match to cover as much of the needle as possible
            const extendedLength = Math.min(needle.length, h.length - idx);
            return { start: idx, length: extendedLength };
          }
        }
      }
      return null;
    }

    for (const pg of pagesRef.current) {
      // Build concatenated page text + offset map
      const segments: { start: number; end: number; item: StoredTextItem }[] = [];
      let pageText = "";

      for (const item of pg.textItems) {
        if (!item.str) continue;
        const start = pageText.length;
        pageText += item.str + " ";
        segments.push({ start, end: pageText.length, item });
      }

      const haystack = normalize(pageText);
      const best = findBestMatch(needle, haystack);

      if (!best) continue;

      const { start: matchStart, length: matchLength } = best;
      const matchEnd = matchStart + matchLength;

      console.log("[PdfViewer] Match found on page", pg.pageNum, "at", matchStart, "–", matchEnd);

      // Find text items that overlap with the matched range
      const hits = segments.filter(({ start, end }) => end > matchStart && start < matchEnd);
      if (hits.length === 0) continue;

      const ctx = pg.overlayCanvas.getContext("2d")!;
      ctx.clearRect(0, 0, pg.overlayCanvas.width, pg.overlayCanvas.height);

      for (const { item } of hits) {
        const { x, y, w, h } = getCanvasCoords(item, pg.viewport);

        // Amber highlight fill
        ctx.fillStyle = "rgba(251, 191, 36, 0.38)";
        ctx.fillRect(x, y - 2, w, h + 5);

        // Amber outline
        ctx.strokeStyle = "rgba(245, 158, 11, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y - 2, w, h + 5);
      }

      // Scroll the matching page into view
      const pageEl = containerRef.current?.querySelector(`[data-page-num="${pg.pageNum}"]`);
      if (pageEl) {
        setTimeout(() => pageEl.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
      }

      break; // Stop at first matching page
    }
  }, [activeQuote]);

  // ── Empty state ────────────────────────────────────────────────────────────
  if (!file) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3 opacity-40">
          <FileText className="mx-auto h-16 w-16 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Brak podglądu dokumentu</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full overflow-auto bg-zinc-900 px-5 py-5">
      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-zinc-900/90">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Renderowanie dokumentu…</p>
        </div>
      )}

      {/* Error state */}
      {loadError && !loading && (
        <div className="flex h-full flex-col items-center justify-center gap-3 text-center px-8">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <p className="text-sm text-destructive">{loadError}</p>
        </div>
      )}

      {/* Pages container */}
      <div
        ref={containerRef}
        className="mx-auto"
        style={{ maxWidth: `${Math.round(RENDER_SCALE * 595)}px` }}
      />
    </div>
  );
}
