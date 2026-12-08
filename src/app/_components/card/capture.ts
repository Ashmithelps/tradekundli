// Browser-only helpers for the share card. Everything happens on the device: the PNG is drawn
// from the DOM into a canvas and handed to the OS share sheet or saved as a download.
// No network request carries the image or any trade data.

export async function renderPng(node: HTMLElement, width: number, height: number): Promise<Blob> {
  // Capturing before web fonts are ready would bake fallback fonts into the image.
  await document.fonts.ready;
  // Loaded on first use: html-to-image is only needed for the share card.
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(node, {
    width,
    height,
    canvasWidth: width,
    canvasHeight: height,
    pixelRatio: 1,
    backgroundColor: "#f6f6f4",
  });
  if (!blob) throw new Error("toBlob returned null");
  return blob;
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Web Share API with the PNG when the browser can share files; otherwise download.
 * Returns what happened. A user cancelling the share sheet is not an error.
 */
export async function shareOrDownload(
  blob: Blob,
  fileName: string,
  meta: { title: string; text: string },
): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], fileName, { type: "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: meta.title, text: meta.text });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // NotAllowedError etc.: fall through to download.
    }
  }
  downloadBlob(blob, fileName);
  return "downloaded";
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
