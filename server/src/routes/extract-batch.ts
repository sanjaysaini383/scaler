import { Router } from "express";
import { NOT_CONFIGURED_HINT, aiStatus, describeLlmError, generateJson, isAiConfigured } from "../llm.js";
import { BATCH_SYSTEM, batchUserPrompt } from "../prompts.js";
import { BatchOut, BatchRequest } from "../schemas.js";

export const extractBatchRouter = Router();

/**
 * "One-breath" extraction: one utterance, many fields. The client's rules
 * engine runs first and calls this when the utterance looks like it carries
 * more than the current answer.
 */
extractBatchRouter.post("/extract-batch", async (req, res) => {
  if (!isAiConfigured()) {
    res.status(503).json({ error: "Multi-field extraction with AI needs a model on the server. " + NOT_CONFIGURED_HINT, code: "not_configured" });
    return;
  }
  const parsed = BatchRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...payload } = parsed.data;

  try {
    const out = await generateJson({
      system: BATCH_SYSTEM,
      user: batchUserPrompt(language, payload),
      schema: BatchOut,
      effort: "low",
      maxTokens: 2048,
      timeoutMs: 30_000,
    });
    const known = new Set(payload.fields.map((f) => f.id));
    res.json({
      provider: aiStatus().provider,
      captured: out.captured.filter((c) => known.has(c.id) && c.value.trim()),
      leftover: out.leftover,
    });
  } catch (error) {
    const { status, message, code } = describeLlmError(error);
    console.error("[arzi] extract-batch failed:", message);
    res.status(status).json({ error: message, code });
  }
});
