import type { FormImage } from "@/forms/types";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_EDGE = 1800;

export function isSupportedFormFile(file: File): boolean {
  return IMAGE_TYPES.has(file.type) || file.type === "application/pdf";
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = src;
  });
}

/**
 * Turn a photographed or scanned form into a FormImage. Photos are
 * downscaled so the longest edge is at most 1800px, which keeps uploads
 * small while leaving printed text legible for extraction.
 */
export async function fileToFormImage(file: File): Promise<FormImage> {
  if (!isSupportedFormFile(file)) {
    throw new Error("Please choose a JPG, PNG, WEBP photo or a PDF.");
  }
  const original = await readAsDataUrl(file);
  if (file.type === "application/pdf") {
    return { dataUrl: original, mediaType: "application/pdf" };
  }

  const img = await loadImage(original);
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  if (scale === 1 && file.type === "image/jpeg") {
    return { dataUrl: original, mediaType: file.type, width: img.width, height: img.height };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl: original, mediaType: file.type, width: img.width, height: img.height };
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.88),
    mediaType: "image/jpeg",
    width: canvas.width,
    height: canvas.height,
  };
}

/** Split a data URL into its media type and base64 payload. */
export function splitDataUrl(dataUrl: string): { mediaType: string; base64: string } {
  const match = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!match) throw new Error("Not a base64 data URL");
  return { mediaType: match[1], base64: match[2] };
}
