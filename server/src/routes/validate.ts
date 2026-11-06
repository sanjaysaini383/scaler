import { Router } from "express";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODEL, describeClaudeError, getClaude, isClaudeConfigured } from "../claude.js";
import { VALIDATION_SYSTEM, validationUserPrompt } from "../prompts.js";
import { ValidateRequest, ValidationOut } from "../schemas.js";

export const validateRouter = Router();

/**
 * Interpret one spoken answer for one field. Called by the client after the
 * offline rules engine has had a go, for free-text answers and anything the
 * rules were unsure about. Low effort keeps the turn fast.
 */
validateRouter.post("/validate", async (req, res) => {
  if (!isClaudeConfigured()) {
    res.status(503).json({ error: "Answer checking with Claude needs ANTHROPIC_API_KEY on the server." });
    return;
  }
  const parsed = ValidateRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...payload } = parsed.data;

  try {
    const response = await getClaude().messages.parse({
      model: MODEL,
      max_tokens: 1024,
      system: [{ type: "text", text: VALIDATION_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: validationUserPrompt(language, payload) }],
      output_config: { effort: "low", format: zodOutputFormat(ValidationOut) },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      res.status(502).json({ error: "Could not interpret the answer." });
      return;
    }
    const out = response.parsed_output;
    res.json({
      model: MODEL,
      status: out.status,
      value: out.value,
      native: out.native,
      confidence: out.confidence,
      message: out.message_en ? { en: out.message_en, ...(out.message_local && language !== "en" ? { [language]: out.message_local } : {}) } : null,
    });
  } catch (error) {
    const { status, message } = describeClaudeError(error);
    console.error("[arzi] validate failed:", message);
    res.status(status).json({ error: message });
  }
});
