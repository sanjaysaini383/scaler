import { Router } from "express";
import { NOT_CONFIGURED_HINT, aiStatus, describeLlmError, generateJson, isAiConfigured } from "../llm.js";
import { EXTRACTION_SYSTEM, extractionUserPrompt } from "../prompts.js";
import { ExtractRequest, ExtractionOut, type BoundingBox, type Extraction, type LanguageCode } from "../schemas.js";

export const extractRouter = Router();

/** Bring a box to page fractions (0..1), whether the model used fractions, percent or a 0..1000 grid. */
export function normaliseBox(b: BoundingBox | null): BoundingBox | undefined {
  if (!b) return undefined;
  const max = Math.max(b.x + b.w, b.y + b.h, b.x, b.y);
  const scale = max <= 1.05 ? 1 : max <= 100.5 ? 100 : 1000;
  const c = (n: number) => Math.min(1, Math.max(0, n / scale));
  const box = { page: b.page, x: c(b.x), y: c(b.y), w: c(b.w), h: c(b.h) };
  if (box.w <= 0 || box.h <= 0) return undefined;
  box.w = Math.min(box.w, 1 - box.x);
  box.h = Math.min(box.h, 1 - box.y);
  return box;
}

/** Convert the model's flat output into the client's FormSchema fragment. */
export function toFormPatch(out: Extraction, language: LanguageCode) {
  const loc = (en: string, local: string | null) => (language === "en" || !local ? { en } : { en, [language]: local });

  return {
    title: out.title,
    titleLocal: out.title_local && language !== "en" ? { [language]: out.title_local } : undefined,
    issuer: out.issuer ?? undefined,
    category: out.category,
    declaration: out.declaration ?? undefined,
    fields: out.fields.map((f) => ({
      id: f.id,
      label: f.label,
      type: f.type,
      required: f.required,
      uppercase: f.uppercase,
      example: f.example ?? undefined,
      question: loc(f.question_en, f.question_local),
      hint: f.hint_en ? loc(f.hint_en, f.hint_local) : undefined,
      options:
        f.options?.map((o) => ({
          value: o.value,
          label: loc(o.label_en, o.label_local),
          aliases: o.aliases,
        })) ?? undefined,
      bbox: normaliseBox(f.bbox),
    })),
    documents: out.documents.map((d) => ({
      id: d.id,
      label: loc(d.label_en, d.label_local),
      optional: d.optional,
    })),
  };
}

extractRouter.post("/extract", async (req, res) => {
  if (!isAiConfigured()) {
    res.status(503).json({ error: "Reading a form with AI needs a model on the server. " + NOT_CONFIGURED_HINT, code: "not_configured" });
    return;
  }
  if (!aiStatus().vision) {
    res.status(501).json({ error: "The configured AI model cannot read images.", code: "no_vision" });
    return;
  }
  const parsed = ExtractRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { image, language } = parsed.data;

  try {
    const out = await generateJson({
      system: EXTRACTION_SYSTEM,
      user: extractionUserPrompt(language),
      image,
      schema: ExtractionOut,
      effort: "high",
      maxTokens: 16000,
      timeoutMs: 180_000,
    });
    if (!out.fields.length) {
      res.status(422).json({ error: "No fillable fields were found. Try a clearer, straighter photo.", code: "no_fields" });
      return;
    }
    res.json({ provider: aiStatus().provider, model: aiStatus().model, form: toFormPatch(out, language) });
  } catch (error) {
    const { status, message, code } = describeLlmError(error);
    console.error("[arzi] extract failed:", message);
    res.status(status).json({ error: message, code });
  }
});
