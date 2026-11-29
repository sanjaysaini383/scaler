import { Router } from "express";
import { NOT_CONFIGURED_HINT, aiStatus, describeLlmError, generateJson, isAiConfigured } from "../llm.js";
import { LOCALIZATION_SYSTEM, localizationUserPrompt } from "../prompts.js";
import { LocalizationOut, LocalizeRequest } from "../schemas.js";

export const localizeRouter = Router();

/**
 * Translate a form's questions, hints, option labels and document names
 * into the requested language. Used for sample forms (which ship with
 * Hindi and English only) and for any form switched to a new language.
 */
localizeRouter.post("/localize", async (req, res) => {
  if (!isAiConfigured()) {
    res.status(503).json({ error: "Localisation needs an AI model on the server. " + NOT_CONFIGURED_HINT, code: "not_configured" });
    return;
  }
  const parsed = LocalizeRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...form } = parsed.data;

  try {
    const out = await generateJson({
      system: LOCALIZATION_SYSTEM,
      user: localizationUserPrompt(language, form),
      schema: LocalizationOut,
      effort: "medium",
      maxTokens: 16000,
    });
    res.json({
      provider: aiStatus().provider,
      language,
      titleLocal: out.title_local,
      fields: out.fields.map((f) => ({
        id: f.id,
        question: f.question_local,
        hint: f.hint_local,
        options: f.options?.map((o) => ({ value: o.value, label: o.label_local, aliases: o.aliases })) ?? null,
      })),
      documents: out.documents.map((d) => ({ id: d.id, label: d.label_local })),
    });
  } catch (error) {
    const { status, message, code } = describeLlmError(error);
    console.error("[arzi] localize failed:", message);
    res.status(status).json({ error: message, code });
  }
});
