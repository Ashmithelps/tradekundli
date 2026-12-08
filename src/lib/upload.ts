export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

export type UploadProblem = "not_csv" | "empty_file" | "too_big";

/** Returns a problem code (UI maps it to text via i18n), or null if the file is acceptable. */
export function validateUploadFile(file: { name: string; size: number }): UploadProblem | null {
  if (!file.name.toLowerCase().endsWith(".csv")) return "not_csv";
  if (file.size === 0) return "empty_file";
  if (file.size > MAX_UPLOAD_BYTES) return "too_big";
  return null;
}
