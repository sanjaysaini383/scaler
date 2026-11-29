import type { FormImage } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import type { OcrLine } from "@/forms/detect";

export interface OcrPage {
  width: number;
  height: number;
  lines: OcrLine[];
  text: string;
}

/** Extra Tesseract language packs for the script the applicant is likely using. */
const EXTRA: Partial<Record<LanguageCode, string>> = { kn: "kan", ta: "tam", bn: "ben", te: "tel", mr: "mar", gu: "guj" };

const STATUS: Record<string, string> = {
  "loading tesseract core": "Loading the text reader",
  "initializing tesseract": "Starting the text reader",
  "loading language traineddata": "Downloading language data (first time only)",
  "initializing api": "Preparing",
  "recognizing text": "Reading the form",
};

function imageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = src;
  });
}

/**
 * Read printed text on a form photo entirely in the browser with Tesseract
 * (WebAssembly). Nothing is uploaded; language data is fetched once from a
 * CDN and cached by the browser.
 */
export async function ocrFormImage(
  image: FormImage,
  language: LanguageCode,
  onProgress?: (note: string, pct: number) => void,
): Promise<OcrPage> {
  if (image.mediaType === "application/pdf") {
    throw new Error("PDFs can only be read with an AI model on the server. Photograph the form instead, or try a sample.");
  }
  const { createWorker } = await import("tesseract.js");
  const langs = ["eng", "hin", ...(EXTRA[language] ? [EXTRA[language]!] : [])];
  const worker = await createWorker(langs, undefined, {
    logger: (m) => {
      const label = STATUS[m.status] ?? "Reading the form";
      onProgress?.(label, Math.round((m.progress ?? 0) * 100));
    },
  });
  try {
    const { data } = await worker.recognize(image.dataUrl, {}, { blocks: true, text: true });
    const lines: OcrLine[] = [];
    for (const block of data.blocks ?? []) {
      for (const para of block.paragraphs) {
        for (const line of para.lines) {
          const words = line.words.filter((w) => w.text.trim()).map((w) => ({ text: w.text.trim(), bbox: w.bbox }));
          if (!words.length) continue;
          lines.push({ text: line.text.trim(), bbox: line.bbox, words });
        }
      }
    }
    // Top-to-bottom, then left-to-right, as a person reads the form.
    lines.sort((a, b) => (Math.abs(a.bbox.y0 - b.bbox.y0) < 8 ? a.bbox.x0 - b.bbox.x0 : a.bbox.y0 - b.bbox.y0));
    const size = image.width && image.height ? { width: image.width, height: image.height } : await imageSize(image.dataUrl);
    return { ...size, lines, text: data.text ?? "" };
  } finally {
    await worker.terminate();
  }
}
