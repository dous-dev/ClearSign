"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const MAX_FILE_SIZE_MB = Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE_MB ?? 10);
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export type UploadState = "idle" | "uploading" | "processing" | "error";

interface FileUploaderProps {
  onFileReady: (file: File) => void;
  uploadState: UploadState;
  progress?: number;
  errorMessage?: string;
}

export function FileUploader({
  onFileReady,
  uploadState,
  progress = 0,
  errorMessage,
}: FileUploaderProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[], rejectedFiles: { errors: { message: string }[] }[]) => {
      setValidationError(null);

      if (rejectedFiles.length > 0) {
        const firstError = rejectedFiles[0]?.errors[0]?.message;
        setValidationError(firstError ?? "Nieprawidłowy plik.");
        return;
      }

      const file = acceptedFiles[0];
      if (!file) return;

      if (file.size > MAX_FILE_SIZE_BYTES) {
        setValidationError(`Plik jest za duży. Maksymalny rozmiar to ${MAX_FILE_SIZE_MB} MB.`);
        return;
      }

      onFileReady(file);
    },
    [onFileReady]
  );

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE_BYTES,
    disabled: uploadState === "uploading" || uploadState === "processing",
  });

  const isLoading = uploadState === "uploading" || uploadState === "processing";
  const displayError = validationError ?? errorMessage;

  return (
    <div className="flex flex-col items-center gap-6 w-full max-w-2xl mx-auto">
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={cn(
          "relative w-full rounded-2xl border-2 border-dashed p-16 text-center cursor-pointer",
          "transition-all duration-300 ease-in-out group",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          !isLoading && "hover:border-primary/60 hover:bg-primary/5",
          isDragActive && !isDragReject && "border-primary bg-primary/10 scale-[1.02]",
          isDragReject && "border-destructive bg-destructive/10",
          isLoading && "cursor-not-allowed opacity-75 border-border",
          !isDragActive && !isDragReject && !isLoading && "border-border bg-card/50"
        )}
      >
        <input {...getInputProps()} />

        {/* Animated background glow on drag */}
        {isDragActive && !isDragReject && (
          <div className="absolute inset-0 rounded-2xl bg-primary/5 blur-xl pointer-events-none" />
        )}

        <div className="relative flex flex-col items-center gap-5">
          {/* Icon */}
          <div
            className={cn(
              "flex h-20 w-20 items-center justify-center rounded-2xl transition-all duration-300",
              isLoading
                ? "bg-secondary"
                : isDragReject
                ? "bg-destructive/20"
                : isDragActive
                ? "bg-primary/20"
                : "bg-secondary group-hover:bg-primary/10"
            )}
          >
            {isLoading ? (
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
            ) : isDragReject ? (
              <AlertCircle className="h-10 w-10 text-destructive" />
            ) : isDragActive ? (
              <Upload className="h-10 w-10 text-primary animate-bounce" />
            ) : (
              <FileText className="h-10 w-10 text-muted-foreground group-hover:text-primary transition-colors duration-300" />
            )}
          </div>

          {/* Text content */}
          {isLoading ? (
            <div className="space-y-2 w-full max-w-xs">
              <p className="text-base font-semibold text-foreground">
                {uploadState === "uploading" ? "Przesyłanie pliku..." : "Analizuję dokument z AI..."}
              </p>
              <p className="text-sm text-muted-foreground">
                {uploadState === "processing"
                  ? "Ekstrakcja tekstu i analiza klauzul. To może zająć chwilę."
                  : "Proszę czekać..."}
              </p>
              <div className="pt-2">
                <Progress value={progress} className="h-1.5" />
                <p className="text-xs text-muted-foreground mt-1.5 text-right">{progress}%</p>
              </div>
            </div>
          ) : isDragReject ? (
            <div className="space-y-1">
              <p className="text-base font-semibold text-destructive">Nieprawidłowy format</p>
              <p className="text-sm text-muted-foreground">Akceptuję wyłącznie pliki PDF.</p>
            </div>
          ) : isDragActive ? (
            <div className="space-y-1">
              <p className="text-base font-semibold text-primary">Upuść plik tutaj</p>
              <p className="text-sm text-muted-foreground">Zaraz zacznę analizę</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-base font-semibold text-foreground">
                Przeciągnij i upuść swój dokument PDF
              </p>
              <p className="text-sm text-muted-foreground">
                lub kliknij, aby wybrać plik z dysku
              </p>
              <p className="text-xs text-muted-foreground/60 pt-1">
                Obsługiwane formaty: PDF · Maks. {MAX_FILE_SIZE_MB} MB
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Validation / error message */}
      {displayError && !isLoading && (
        <div className="flex items-start gap-2.5 w-full rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
          <p className="text-sm text-destructive">{displayError}</p>
        </div>
      )}

      {/* Manual browse button */}
      {!isLoading && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span>lub</span>
          <div className="h-px flex-1 bg-border" />
        </div>
      )}
      {!isLoading && (
        <Button
          variant="outline"
          size="lg"
          onClick={() => {
            const input = document.querySelector<HTMLInputElement>('input[type="file"]');
            input?.click();
          }}
          className="w-full max-w-xs"
        >
          <FileText className="h-4 w-4" />
          Wybierz plik PDF
        </Button>
      )}
    </div>
  );
}
