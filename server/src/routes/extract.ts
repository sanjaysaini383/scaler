import { Router } from "express";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODEL, describeClaudeError, getClaude, isClaudeConfigured } from "../claude.js";
import { EXTRACTION_SYSTEM, extractionUserPrompt } from "../prompts.js";
import { ExtractRequest, ExtractionOut, type Extraction, type LanguageCode } from "../schemas.js";

export const extractRouter = Router();

/** Convert Claude's flat output into the client's FormSchema fragment. */
export function toFormPatch(out: Extraction, language: LanguageCode) {
  const loc = (en: string, local: string | null) =>
    language === "en" || !local ? { en } : { en, [language]: local };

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
      bbox: f.bbox ?? undefined,
    })),
    documents: out.documents.map((d) => ({
      id: d.id,
      label: loc(d.label_en, d.label_local),
      optional: d.optional,
    })),
  };
}

extractRouter.post("/extract", async (req, res) => {
  if (!isClaudeConfigured()) {
    res.status(503).json({ error: "Reading a photographed form needs ANTHROPIC_API_KEY on the server." });
    return;
  }
  const parsed = ExtractRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { image, language } = parsed.data;

  const source: Anthropic.ContentBlockParam =
    image.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: image.base64 } }
      : { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.base64 } };

  try {
    const response = await getClaude().messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: [{ type: "text", text: EXTRACTION_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: [source, { type: "text", text: extractionUserPrompt(language) }] }],
      output_config: { effort: "high", format: zodOutputFormat(ExtractionOut) },
    });

    if (response.stop_reason === "refusal") {
      res.status(422).json({ error: "The model declined to read this document." });
      return;
    }
    if (!response.parsed_output) {
      res.status(502).json({ error: "The form could not be parsed into fields. Try a clearer photo." });
      return;
    }
    res.json({ model: MODEL, form: toFormPatch(response.parsed_output, language) });
  } catch (error) {
    const { status, message } = describeClaudeError(error);
    console.error("[arzi] extract failed:", message);
    res.status(status).json({ error: message });
  }
});
