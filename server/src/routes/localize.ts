import { Router } from "express";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODEL, describeClaudeError, getClaude, isClaudeConfigured } from "../claude.js";
import { LOCALIZATION_SYSTEM, localizationUserPrompt } from "../prompts.js";
import { LocalizationOut, LocalizeRequest } from "../schemas.js";

export const localizeRouter = Router();

/**
 * Translate a form's questions, hints, option labels and document names
 * into the requested language. Used for sample forms (which ship with
 * Hindi and English only) and for any form switched to a new language.
 */
localizeRouter.post("/localize", async (req, res) => {
  if (!isClaudeConfigured()) {
    res.status(503).json({ error: "Localisation needs ANTHROPIC_API_KEY on the server." });
    return;
  }
  const parsed = LocalizeRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...form } = parsed.data;

  try {
    const response = await getClaude().messages.parse({
      model: MODEL,
      max_tokens: 16000,
      system: [{ type: "text", text: LOCALIZATION_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: localizationUserPrompt(language, form) }],
      output_config: { effort: "medium", format: zodOutputFormat(LocalizationOut) },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      res.status(502).json({ error: "Could not localise this form." });
      return;
    }
    const out = response.parsed_output;
    res.json({
      model: MODEL,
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
    const { status, message } = describeClaudeError(error);
    console.error("[arzi] localize failed:", message);
    res.status(status).json({ error: message });
  }
});
