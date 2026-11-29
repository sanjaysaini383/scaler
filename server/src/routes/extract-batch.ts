import { Router } from "express";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MODEL, describeClaudeError, getClaude, isClaudeConfigured } from "../claude.js";
import { BATCH_SYSTEM, batchUserPrompt } from "../prompts.js";
import { BatchOut, BatchRequest } from "../schemas.js";

export const extractBatchRouter = Router();

/**
 * "One-breath" extraction: one utterance, many fields. The client's rules
 * engine runs first and calls this when the utterance looks like it carries
 * more than the current answer, or when Claude is simply available.
 */
extractBatchRouter.post("/extract-batch", async (req, res) => {
  if (!isClaudeConfigured()) {
    res.status(503).json({ error: "Multi-field extraction with Claude needs ANTHROPIC_API_KEY on the server." });
    return;
  }
  const parsed = BatchRequest.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }
  const { language, ...payload } = parsed.data;

  try {
    const response = await getClaude().messages.parse({
      model: MODEL,
      max_tokens: 2048,
      system: [{ type: "text", text: BATCH_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: batchUserPrompt(language, payload) }],
      output_config: { effort: "low", format: zodOutputFormat(BatchOut) },
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      res.status(502).json({ error: "Could not interpret the answer." });
      return;
    }
    const known = new Set(payload.fields.map((f) => f.id));
    const out = response.parsed_output;
    res.json({
      model: MODEL,
      captured: out.captured.filter((c) => known.has(c.id) && c.value.trim()),
      leftover: out.leftover,
    });
  } catch (error) {
    const { status, message } = describeClaudeError(error);
    console.error("[arzi] extract-batch failed:", message);
    res.status(status).json({ error: message });
  }
});
