const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = ["application/pdf"];

export interface FileValidationError {
  field: string;
  message: string;
}

/**
 * Server-side file validation — never trust client-side checks alone.
 */
export function validatePdfFile(
  file: File | null | undefined
): FileValidationError | null {
  if (!file) {
    return { field: "pdf", message: "Nie przesłano żadnego pliku." };
  }

  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      field: "pdf",
      message: `Niedozwolony typ pliku: "${file.type}". Akceptuję wyłącznie PDF.`,
    };
  }

  if (file.size === 0) {
    return { field: "pdf", message: "Przesłany plik jest pusty." };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / 1024 / 1024).toFixed(1);
    return {
      field: "pdf",
      message: `Plik jest za duży (${sizeMb} MB). Maksymalny rozmiar to 10 MB.`,
    };
  }

  return null;
}
