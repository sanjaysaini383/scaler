import { PDFDocument, PDFPage, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import type { AnswerMap, FormSchema } from "@/forms/types";
import { localized } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { splitDataUrl } from "@/lib/image";
import { computeNudges } from "@/engine/nudges";

const A4 = { w: 595.28, h: 841.89 };
const INK = rgb(0.1, 0.09, 0.08);
const MUTED = rgb(0.42, 0.38, 0.35);
const SAFFRON = rgb(0.88, 0.48, 0.12);
const LINE = rgb(0.85, 0.8, 0.72);

/**
 * Helvetica only covers WinAnsi. Values are already Latin (the engine
 * transliterates), but be safe: drop glyphs the font cannot encode so a
 * stray native character never breaks the export.
 */
function safe(text: string): string {
  return text
    .replace(/₹\s*/g, "Rs. ")
    .replace(/\(Rs\. \)/g, "(Rs.)")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^ -~ -ÿ]/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  // Measure exactly what will be drawn: the standard font cannot encode "₹" and friends.
  const words = safe(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? line + " " + w : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
}

function drawTypedCopy(doc: PDFDocument, fonts: Fonts, form: FormSchema, answers: AnswerMap, language: LanguageCode) {
  let page = doc.addPage([A4.w, A4.h]);
  const margin = 48;
  const width = A4.w - margin * 2;
  let y = A4.h - margin;

  const newPage = () => {
    page = doc.addPage([A4.w, A4.h]);
    y = A4.h - margin;
  };
  const ensure = (needed: number) => {
    if (y - needed < margin + 40) newPage();
  };
  const text = (t: string, opts: { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; x?: number } = {}) => {
    page.drawText(safe(t), { x: opts.x ?? margin, y, size: opts.size ?? 10.5, font: opts.font ?? fonts.regular, color: opts.color ?? INK });
  };

  // Header band
  page.drawRectangle({ x: 0, y: A4.h - 6, width: A4.w, height: 6, color: SAFFRON });
  text("ARZI  |  Typed copy of application", { size: 8, color: MUTED });
  y -= 22;
  for (const line of wrap(form.title, fonts.bold, 18, width)) {
    text(line, { size: 18, font: fonts.bold });
    y -= 22;
  }
  if (form.issuer) {
    text(form.issuer, { size: 10, color: MUTED });
    y -= 14;
  }
  text("Prepared on " + new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }), { size: 9, color: MUTED });
  y -= 18;
  page.drawLine({ start: { x: margin, y }, end: { x: A4.w - margin, y }, thickness: 1, color: LINE });
  y -= 18;

  // Fields
  const labelW = 200;
  for (const f of form.fields) {
    const a = answers[f.id];
    const value = a && a.source !== "skipped" ? a.value || "-" : "";
    const valueLines = wrap(value || "________________________", fonts.bold, 11.5, width - labelW - 8);
    const rowH = Math.max(1, valueLines.length) * 15 + 10;
    ensure(rowH);
    // Bilingual labels lose their Devanagari half here; drop the dangling " / :" it leaves.
    const label = safe(f.label).replace(/(\s*[/:|]\s*)+$/, "").trim() || f.id.replace(/_/g, " ");
    text(label.toUpperCase(), { size: 8, color: MUTED });
    let vy = y;
    for (const l of valueLines) {
      page.drawText(safe(l), { x: margin + labelW, y: vy, size: 11.5, font: fonts.bold, color: value ? INK : MUTED });
      vy -= 15;
    }
    y -= rowH;
    page.drawLine({ start: { x: margin, y: y + 12 }, end: { x: A4.w - margin, y: y + 12 }, thickness: 0.5, color: LINE });
  }

  // Documents, including any Arzi added from the answers
  const nudges = computeNudges(form, answers);
  const extraDocs = nudges.filter((n) => n.kind === "document").map((n) => n.text.en);
  const docLabels = [...form.documents.map((d) => localized(d.label, "en") + (d.optional ? " (if available)" : "")), ...extraDocs];
  if (docLabels.length) {
    ensure(40);
    y -= 10;
    text("Documents to attach", { size: 12, font: fonts.bold });
    y -= 18;
    for (const label of docLabels) {
      const lines = wrap(label, fonts.regular, 10.5, width - 24);
      ensure(lines.length * 14 + 4);
      page.drawRectangle({ x: margin, y: y - 2, width: 10, height: 10, borderColor: INK, borderWidth: 0.8 });
      for (const l of lines) {
        page.drawText(safe(l), { x: margin + 18, y, size: 10.5, font: fonts.regular, color: INK });
        y -= 14;
      }
      y -= 2;
    }
  }

  // Notes from the answers (eligibility limits, double-checks)
  const notes = nudges.filter((n) => n.kind !== "document");
  if (notes.length) {
    ensure(40);
    y -= 8;
    text("Before you submit", { size: 12, font: fonts.bold });
    y -= 18;
    for (const n of notes) {
      const lines = wrap((n.kind === "check" ? "Check: " : "Note: ") + n.text.en, fonts.regular, 10, width - 12);
      ensure(lines.length * 13 + 4);
      for (const l of lines) {
        page.drawText(safe(l), { x: margin + 6, y, size: 10, font: fonts.regular, color: n.kind === "check" ? rgb(0.7, 0.14, 0.1) : INK });
        y -= 13;
      }
      y -= 3;
    }
  }

  // Declaration and signature
  ensure(120);
  y -= 14;
  text("Declaration", { size: 12, font: fonts.bold });
  y -= 16;
  const decl = form.declaration ?? "I declare that the information given above is true and correct to the best of my knowledge.";
  for (const l of wrap(decl, fonts.regular, 10, width)) {
    text(l, { size: 10 });
    y -= 13;
  }
  y -= 34;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 200, y }, thickness: 0.8, color: INK });
  page.drawLine({ start: { x: A4.w - margin - 160, y }, end: { x: A4.w - margin, y }, thickness: 0.8, color: INK });
  y -= 12;
  text("Signature / thumb impression of applicant", { size: 8, color: MUTED });
  page.drawText("Date", { x: A4.w - margin - 160, y, size: 8, font: fonts.regular, color: MUTED });

  // Footer on every page
  for (const p of doc.getPages()) {
    p.drawText("Filled by voice with Arzi (" + language + "). Please check every entry before submitting.", {
      x: margin,
      y: 24,
      size: 7.5,
      font: fonts.regular,
      color: MUTED,
    });
  }
}

async function drawOverlay(doc: PDFDocument, fonts: Fonts, form: FormSchema, answers: AnswerMap): Promise<boolean> {
  if (!form.image) return false;
  const placed = form.fields.filter((f) => f.bbox && answers[f.id] && answers[f.id].source !== "skipped");
  if (!placed.length) return false;

  const { mediaType, base64 } = splitDataUrl(form.image.dataUrl);
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const pages: PDFPage[] = [];

  if (mediaType === "application/pdf") {
    const src = await PDFDocument.load(bytes);
    const copied = await doc.copyPages(src, src.getPageIndices());
    for (const p of copied) pages.push(doc.addPage(p));
  } else {
    const img = mediaType === "image/png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const scale = Math.min(A4.w / img.width, A4.h / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    const page = doc.addPage([w, h]);
    page.drawImage(img, { x: 0, y: 0, width: w, height: h });
    pages.push(page);
  }

  for (const f of placed) {
    const page = pages[(f.bbox!.page ?? 1) - 1] ?? pages[0];
    const { width, height } = page.getSize();
    const box = { x: f.bbox!.x * width, y: height - (f.bbox!.y + f.bbox!.h) * height, w: f.bbox!.w * width, h: f.bbox!.h * height };
    const value = safe(answers[f.id].value);
    if (!value) continue;
    let size = Math.min(12, Math.max(7, box.h * 0.6));
    while (size > 6 && fonts.bold.widthOfTextAtSize(value, size) > box.w - 4) size -= 0.5;
    // Blanks are usually an underline through the lower part of the box: sit the text just above it.
    page.drawText(value, { x: box.x + 2, y: box.y + (box.h - size) / 2 + 1 + size * 0.4, size, font: fonts.bold, color: rgb(0.1, 0.1, 0.45) });
  }
  return true;
}

/**
 * Build the printable PDF: the original form with answers written into the
 * boxes (when positions are known), followed by a clean typed copy with the
 * document checklist and declaration.
 */
export async function buildFilledPdf(form: FormSchema, answers: AnswerMap, language: LanguageCode): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(form.title + " - filled with Arzi");
  doc.setProducer("Arzi");
  doc.setCreator("Arzi voice-first form assistant");
  const fonts: Fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  await drawOverlay(doc, fonts, form, answers);
  drawTypedCopy(doc, fonts, form, answers, language);
  return doc.save();
}
