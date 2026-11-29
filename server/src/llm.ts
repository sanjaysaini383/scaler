import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

/**
 * One interface over several AI providers, so Arzi runs with whatever the
 * person has: a free Google Gemini key, a free Groq key, a local Ollama
 * model with no key at all, any OpenAI-compatible endpoint, or Anthropic.
 *
 * Selection: LLM_PROVIDER if set, otherwise the first one configured in
 * this order: ANTHROPIC_API_KEY, GEMINI_API_KEY, GROQ_API_KEY,
 * LLM_BASE_URL (+ LLM_MODEL), OLLAMA_MODEL. With none, the server reports
 * `ai: false` and the client uses its offline rules engine and in-browser OCR.
 */

export type ProviderId = "anthropic" | "gemini" | "groq" | "openai-compatible" | "ollama";
export type Effort = "low" | "medium" | "high";

export interface ImageInput {
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  base64: string;
}

export interface GenerateOptions<T extends z.ZodType> {
  system: string;
  user: string;
  image?: ImageInput;
  schema: T;
  effort: Effort;
  maxTokens: number;
  timeoutMs?: number;
}

interface Provider {
  id: ProviderId;
  label: string;
  model: string;
  /** Model used when the request carries an image or PDF; null when unsupported. */
  visionModel: string | null;
  generate<T extends z.ZodType>(opts: GenerateOptions<T>): Promise<z.infer<T>>;
}

export class LlmError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string = "llm_error",
  ) {
    super(message);
    this.name = "LlmError";
  }
}

const env = (k: string) => {
  const v = process.env[k];
  return v && v.trim() ? v.trim() : undefined;
};

// ---------------------------------------------------------------------------
// JSON helpers for providers without native schema-constrained output
// ---------------------------------------------------------------------------

type JsonSchema = {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  oneOf?: JsonSchema[];
};

function allowsNull(s: JsonSchema): boolean {
  if (Array.isArray(s.type) && s.type.includes("null")) return true;
  if (s.type === "null") return true;
  return [...(s.anyOf ?? []), ...(s.oneOf ?? [])].some(allowsNull);
}

function typeOf(s: JsonSchema): string | undefined {
  if (typeof s.type === "string") return s.type;
  if (Array.isArray(s.type)) return s.type.find((t) => t !== "null");
  const alt = [...(s.anyOf ?? []), ...(s.oneOf ?? [])].find((x) => x.type && x.type !== "null");
  return alt ? typeOf(alt) : undefined;
}

/**
 * Models in plain JSON mode often omit nullable keys or empty arrays.
 * Fill those in from the schema so validation fails only on real problems.
 */
function fillDefaults(value: unknown, schema: JsonSchema): unknown {
  const t = typeOf(schema);
  if (t === "object" && value && typeof value === "object" && !Array.isArray(value)) {
    const obj = { ...(value as Record<string, unknown>) };
    for (const [key, sub] of Object.entries(schema.properties ?? {})) {
      if (obj[key] === undefined) {
        if (allowsNull(sub)) obj[key] = null;
        else if (typeOf(sub) === "array") obj[key] = [];
        else if (typeOf(sub) === "boolean") obj[key] = false;
      } else {
        obj[key] = fillDefaults(obj[key], sub);
      }
    }
    return obj;
  }
  if (t === "array" && Array.isArray(value) && schema.items) {
    return value.map((v) => fillDefaults(v, schema.items!));
  }
  return value;
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/^﻿/, "").trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(cleaned);
  const candidate = fenced ? fenced[1] : cleaned;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        /* fall through */
      }
    }
  }
  throw new LlmError("The AI model did not return valid JSON.", 502, "bad_json");
}

/** Schema of the value at `path`, following properties and array items. */
function schemaAt(root: JsonSchema, path: PropertyKey[]): JsonSchema[] {
  const chain: JsonSchema[] = [root];
  let cur: JsonSchema | undefined = root;
  for (const key of path) {
    if (!cur) break;
    const variants: JsonSchema[] = [cur, ...(cur.anyOf ?? []), ...(cur.oneOf ?? [])];
    cur = typeof key === "number" ? variants.find((v) => v.items)?.items : variants.find((v) => v.properties?.[String(key)])?.properties?.[String(key)];
    if (cur) chain.push(cur);
  }
  return chain;
}

/**
 * When an optional (nullable) part of the answer is malformed, e.g. a box
 * missing its width, keep the rest: set the nearest nullable ancestor to null.
 */
function nullOutBroken(value: unknown, root: JsonSchema, paths: PropertyKey[][]): unknown {
  const copy = structuredClone(value) as Record<PropertyKey, unknown>;
  let changed = false;
  for (const path of paths) {
    const chain = schemaAt(root, path);
    for (let depth = Math.min(path.length, chain.length - 1); depth >= 1; depth--) {
      if (!allowsNull(chain[depth])) continue;
      let parent: Record<PropertyKey, unknown> | undefined = copy;
      for (const key of path.slice(0, depth - 1)) parent = parent?.[key] as Record<PropertyKey, unknown> | undefined;
      if (parent && typeof parent === "object") {
        parent[path[depth - 1]] = null;
        changed = true;
      }
      break;
    }
  }
  return changed ? copy : null;
}

function parseWithSchema<T extends z.ZodType>(text: string, schema: T): z.infer<T> {
  const raw = extractJson(text);
  const json = z.toJSONSchema(schema) as JsonSchema;
  const filled = fillDefaults(raw, json);
  let parsed = schema.safeParse(filled);
  if (!parsed.success && filled && typeof filled === "object") {
    const repaired = nullOutBroken(filled, json, parsed.error.issues.map((i) => i.path));
    if (repaired) parsed = schema.safeParse(repaired);
  }
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new LlmError(
      "The AI model's answer did not match the expected shape" + (first ? " (" + first.path.join(".") + ": " + first.message + ")" : "") + ".",
      502,
      "bad_shape",
    );
  }
  return parsed.data;
}

function schemaInstruction(schema: z.ZodType): string {
  return (
    "\n\nRespond with one JSON object only: no prose, no markdown, no code fences. " +
    "Include every property; use null where a value is unknown. The object must match this JSON Schema:\n" +
    JSON.stringify(z.toJSONSchema(schema))
  );
}

async function postJson(url: string, body: unknown, headers: Record<string, string>, timeoutMs: number, who: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new LlmError(timedOut ? who + " took too long to answer." : "Could not reach " + who + ".", 502, timedOut ? "timeout" : "unreachable");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON error body */
  }
  if (!res.ok) {
    const msg =
      (data as { error?: { message?: string } } | null)?.error?.message ??
      (typeof (data as { error?: unknown } | null)?.error === "string" ? (data as { error: string }).error : null) ??
      text.slice(0, 200) ??
      "";
    if (res.status === 401 || res.status === 403 || /api key|api_key|unauthori[sz]ed|permission/i.test(msg)) {
      throw new LlmError("The " + who + " API key on the server was rejected.", 502, "auth");
    }
    if (res.status === 429) throw new LlmError(who + " is rate-limiting requests. Please try again in a moment.", 503, "rate_limit");
    if (res.status === 404) throw new LlmError(who + " does not know this model (" + msg + "). Set the model name in server/.env.", 502, "model");
    throw new LlmError(who + " error " + res.status + ": " + msg, 502, "upstream");
  }
  return data;
}

// ---------------------------------------------------------------------------
// Providers
// ---------------------------------------------------------------------------

function anthropicProvider(): Provider {
  const model = env("ARZI_MODEL") ?? env("ANTHROPIC_MODEL") ?? "claude-opus-5-5";
  let client: Anthropic | null = null;
  const getClient = () => (client ??= new Anthropic());
  return {
    id: "anthropic",
    label: "Claude",
    model,
    visionModel: model,
    async generate(opts) {
      const content: Anthropic.ContentBlockParam[] = [];
      if (opts.image) {
        content.push(
          opts.image.mediaType === "application/pdf"
            ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: opts.image.base64 } }
            : { type: "image", source: { type: "base64", media_type: opts.image.mediaType, data: opts.image.base64 } },
        );
      }
      content.push({ type: "text", text: opts.user });
      try {
        const response = await getClient().messages.parse(
          {
            model,
            max_tokens: opts.maxTokens,
            system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
            messages: [{ role: "user", content }],
            output_config: { effort: opts.effort, format: zodOutputFormat(opts.schema) },
          },
          { timeout: opts.timeoutMs ?? 120_000 },
        );
        if (response.stop_reason === "refusal") throw new LlmError("The model declined this request.", 422, "refusal");
        if (!response.parsed_output) throw new LlmError("The model's answer could not be parsed.", 502, "bad_shape");
        return response.parsed_output as z.infer<typeof opts.schema>;
      } catch (error) {
        if (error instanceof LlmError) throw error;
        if (error instanceof Anthropic.AuthenticationError) throw new LlmError("The Anthropic API key on the server was rejected.", 502, "auth");
        if (error instanceof Anthropic.RateLimitError) throw new LlmError("Claude is busy right now. Please try again in a moment.", 503, "rate_limit");
        if (error instanceof Anthropic.BadRequestError) throw new LlmError("Claude rejected the request: " + error.message, 400, "bad_request");
        if (error instanceof Anthropic.APIConnectionError) throw new LlmError("Could not reach the Anthropic API.", 502, "unreachable");
        if (error instanceof Anthropic.APIError) throw new LlmError("Anthropic API error " + error.status + ": " + error.message, 502, "upstream");
        throw error;
      }
    },
  };
}

/** Google Gemini via the REST API. Free keys: https://aistudio.google.com/apikey */
function geminiProvider(): Provider {
  const key = env("GEMINI_API_KEY") ?? env("GOOGLE_API_KEY")!;
  // Measured 29 Nov 2026 on a free key: gemini-3.5-flash-lite read a 14-field
  // form photo in 5-7 s; gemini-3.6-flash took ~23 s; gemini-3.5-flash hit
  // "high demand" 503s and timeouts; gemini-flash-lite-latest answered a
  // conversation turn in ~0.8 s and scored 5/5 on Hinglish answer checks;
  // gemini-flash-latest hung and the 2.5 models are retired. So: fast models
  // first, a stronger one as fallback, and move on when one is busy.
  const model = env("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
  const fastModel = env("GEMINI_FAST_MODEL") ?? "gemini-flash-lite-latest";
  const fallbacks = (env("GEMINI_FALLBACK_MODELS") ?? "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-flash-lite-latest")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const base = (env("GEMINI_BASE_URL") ?? "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
  /** Failures worth trying another model for: busy, slow, unknown model, empty reply. */
  const retryable = new Set(["timeout", "rate_limit", "upstream", "model", "empty", "unreachable", "bad_json"]);

  async function once<T extends z.ZodType>(use: string, opts: GenerateOptions<T>, timeoutMs: number): Promise<z.infer<T>> {
    const parts: Record<string, unknown>[] = [];
    if (opts.image) parts.push({ inlineData: { mimeType: opts.image.mediaType, data: opts.image.base64 } });
    parts.push({ text: opts.user });
    const data = (await postJson(
      base + "/models/" + encodeURIComponent(use) + ":generateContent",
      {
        systemInstruction: { parts: [{ text: opts.system + schemaInstruction(opts.schema) }] },
        contents: [{ role: "user", parts }],
        // Thinking models count reasoning against the output budget, so leave headroom.
        generationConfig: { responseMimeType: "application/json", maxOutputTokens: Math.max(opts.maxTokens, 8192) },
      },
      { "x-goog-api-key": key },
      timeoutMs,
      "Gemini",
    )) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
    };
    if (data?.promptFeedback?.blockReason) throw new LlmError("Gemini declined this request (" + data.promptFeedback.blockReason + ").", 422, "refusal");
    const cand = data?.candidates?.[0];
    const text = (cand?.content?.parts ?? [])
      .filter((p) => !p.thought && typeof p.text === "string")
      .map((p) => p.text)
      .join("");
    if (!text) {
      const reason = cand?.finishReason ?? "no content";
      throw new LlmError("Gemini returned no answer (" + reason + ").", reason === "SAFETY" ? 422 : 502, "empty");
    }
    return parseWithSchema(text, opts.schema);
  }

  return {
    id: "gemini",
    label: "Gemini",
    model,
    visionModel: model,
    async generate(opts) {
      // Conversation turns (low effort, no image) need speed more than depth.
      const first = opts.effort === "low" && !opts.image ? fastModel : model;
      const chain = [first, ...fallbacks.filter((m) => m !== first)];
      const total = opts.timeoutMs ?? 120_000;
      const deadline = Date.now() + total;
      let last: unknown = null;
      for (let i = 0; i < chain.length; i++) {
        const left = deadline - Date.now();
        if (left < 2_000) break;
        // A healthy model answers well inside 30 s; past that it is busy, so leave room for a fallback.
        const budget = i < chain.length - 1 ? Math.min(left, Math.max(8_000, Math.min(30_000, Math.round(total * 0.4)))) : left;
        try {
          return await once(chain[i], opts, budget);
        } catch (e) {
          last = e;
          if (!(e instanceof LlmError) || !retryable.has(e.code)) throw e;
          console.warn("[arzi] gemini " + chain[i] + " failed (" + e.code + "), trying " + (chain[i + 1] ?? "nothing else"));
        }
      }
      throw last ?? new LlmError("Gemini took too long to answer.", 502, "timeout");
    },
  };
}

/** Groq, Ollama, OpenRouter, LM Studio and anything else speaking the OpenAI chat API. */
function openAiCompatible(id: ProviderId, label: string, baseUrl: string, apiKey: string | undefined, model: string, visionModel: string | null): Provider {
  const url = baseUrl.replace(/\/$/, "") + "/chat/completions";
  const reasoning = /gpt-oss|o\d|reason/i.test(model);
  return {
    id,
    label,
    model,
    visionModel,
    async generate(opts) {
      if (opts.image && !visionModel) {
        throw new LlmError(label + " is set up without a vision model, so it cannot read a photo.", 501, "no_vision");
      }
      if (opts.image?.mediaType === "application/pdf") {
        throw new LlmError(label + " cannot read PDFs. Photograph the form instead.", 501, "no_pdf");
      }
      const user = opts.image
        ? [
            { type: "text", text: opts.user },
            { type: "image_url", image_url: { url: "data:" + opts.image.mediaType + ";base64," + opts.image.base64 } },
          ]
        : opts.user;
      const body: Record<string, unknown> = {
        model: opts.image ? visionModel : model,
        messages: [
          { role: "system", content: opts.system + schemaInstruction(opts.schema) },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        max_tokens: Math.max(opts.maxTokens, 4096),
      };
      if (id === "groq" && reasoning) body.reasoning_effort = opts.effort;
      const data = (await postJson(
        url,
        body,
        apiKey ? { Authorization: "Bearer " + apiKey } : {},
        opts.timeoutMs ?? 120_000,
        label,
      )) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
      const text = data?.choices?.[0]?.message?.content ?? "";
      if (!text) throw new LlmError(label + " returned no answer (" + (data?.choices?.[0]?.finish_reason ?? "empty") + ").", 502, "empty");
      return parseWithSchema(text, opts.schema);
    },
  };
}

function groqProvider(): Provider {
  return openAiCompatible(
    "groq",
    "Groq",
    env("GROQ_BASE_URL") ?? "https://api.groq.com/openai/v1",
    env("GROQ_API_KEY"),
    env("GROQ_MODEL") ?? "openai/gpt-oss-120b",
    env("GROQ_VISION_MODEL") ?? null,
  );
}

function ollamaProvider(): Provider {
  const model = env("OLLAMA_MODEL")!;
  return openAiCompatible(
    "ollama",
    "Ollama",
    env("OLLAMA_URL") ?? "http://localhost:11434/v1",
    undefined,
    model,
    env("OLLAMA_VISION_MODEL") ?? null,
  );
}

function customProvider(): Provider {
  return openAiCompatible(
    "openai-compatible",
    env("LLM_LABEL") ?? "AI",
    env("LLM_BASE_URL")!,
    env("LLM_API_KEY"),
    env("LLM_MODEL")!,
    env("LLM_VISION_MODEL") ?? null,
  );
}

function pickProvider(): Provider | null {
  const wanted = env("LLM_PROVIDER")?.toLowerCase();
  const available: Record<string, () => Provider | null> = {
    anthropic: () => (env("ANTHROPIC_API_KEY") || env("ANTHROPIC_AUTH_TOKEN") ? anthropicProvider() : null),
    gemini: () => (env("GEMINI_API_KEY") || env("GOOGLE_API_KEY") ? geminiProvider() : null),
    groq: () => (env("GROQ_API_KEY") ? groqProvider() : null),
    "openai-compatible": () => (env("LLM_BASE_URL") && env("LLM_MODEL") ? customProvider() : null),
    ollama: () => (env("OLLAMA_MODEL") ? ollamaProvider() : null),
  };
  if (wanted && wanted !== "none") {
    const make = available[wanted];
    if (!make) throw new Error("Unknown LLM_PROVIDER '" + wanted + "'. Use one of: " + Object.keys(available).join(", ") + ", none.");
    const p = make();
    if (!p) console.warn("[arzi] LLM_PROVIDER=" + wanted + " but its key or model is not set; running without AI.");
    return p;
  }
  if (wanted === "none") return null;
  for (const make of Object.values(available)) {
    const p = make();
    if (p) return p;
  }
  return null;
}

let cached: { provider: Provider | null } | null = null;

function provider(): Provider | null {
  cached ??= { provider: pickProvider() };
  return cached.provider;
}

export function aiStatus(): { ai: boolean; provider: ProviderId | null; label: string | null; model: string | null; vision: boolean } {
  const p = provider();
  return { ai: !!p, provider: p?.id ?? null, label: p?.label ?? null, model: p?.model ?? null, vision: !!p?.visionModel };
}

export function isAiConfigured(): boolean {
  return provider() !== null;
}

/** Ask the configured model for JSON matching `schema`. Throws LlmError on any failure. */
export async function generateJson<T extends z.ZodType>(opts: GenerateOptions<T>): Promise<z.infer<T>> {
  const p = provider();
  if (!p) throw new LlmError("No AI provider is configured on the server.", 503, "not_configured");
  return p.generate(opts);
}

/** Status code and a message safe to show in the UI. */
export function describeLlmError(error: unknown): { status: number; message: string; code: string } {
  if (error instanceof LlmError) return { status: error.status, message: error.message, code: error.code };
  return { status: 500, message: error instanceof Error ? error.message : "Unexpected server error.", code: "internal" };
}

export const NOT_CONFIGURED_HINT =
  "Add a free GEMINI_API_KEY (https://aistudio.google.com/apikey) or GROQ_API_KEY, or set OLLAMA_MODEL for a local model, in server/.env.";
