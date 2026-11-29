import { Router } from "express";
import { NOT_CONFIGURED_HINT, aiStatus, describeLlmError, generateJson, isAiConfigured } from "../llm.js";
import { VALIDATION_SYSTEM, validationUserPrompt } from "../prompts.js";
import { ValidateRequest, ValidationOut } from "../schemas.js";

export const validateRouter = Router();

/**
 * Interpret one spoken answer for one field. Called by the client after the
 * offline rules engine has had a go, for free-text answers and anything the
 * rules were unsure about. Low effort keeps the turn fast.
 */
validateRouter.post("/validate", async (req, res) => {
  if (!isAiConfigured()) {
    res.status(503).json({ error: "Answer checking with AI needs a model on the server. " + NOT_CONFIGURED_HINT, code: "not_configured" });
    return;
  }
  const parsed = ValidateRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...payload } = parsed.data;

  try {
    const out = await generateJson({
      system: VALIDATION_SYSTEM,
      user: validationUserPrompt(language, payload),
      schema: ValidationOut,
      effort: "low",
      maxTokens: 1024,
      timeoutMs: 30_000,
    });
    res.json({
      provider: aiStatus().provider,
      status: out.status,
      value: out.value,
      native: out.native,
      confidence: out.confidence,
      message: out.message_en ? { en: out.message_en, ...(out.message_local && language !== "en" ? { [language]: out.message_local } : {}) } : null,
    });
  } catch (error) {
    const { status, message, code } = describeLlmError(error);
    console.error("[arzi] validate failed:", message);
    res.status(status).json({ error: message, code });
  }
});
