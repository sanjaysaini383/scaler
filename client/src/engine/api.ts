import type { Confidence, FormField, FormImage, FormSchema, Localized, RequiredDocument } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { splitDataUrl } from "@/lib/image";
import type { ValidationResult } from "./types";

export interface Health {
  ok: boolean;
  ai: boolean;
  provider: string | null;
  label: string | null;
  vision: boolean;
  model: string | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Optional API origin, e.g. a Render deploy, so a static host can still reach the server. */
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? "").replace(/\/+$/, "");

async function request<T>(path: string, init?: RequestInit, timeoutMs = 120_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(API_BASE + path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) throw new ApiError(body.error ?? "Request failed (" + res.status + ")", res.status);
    return body;
  } finally {
    clearTimeout(timer);
  }
}

let healthCache: { at: number; value: Health } | null = null;

/** Is the API up, and does it have an AI model? Cached for 30 seconds. */
export async function getHealth(): Promise<Health> {
  // A good answer is kept for 30 s; a failure only for 5 s, so a busy moment never disables AI for long.
  if (healthCache && Date.now() - healthCache.at < (healthCache.value.ok ? 30_000 : 5_000)) return healthCache.value;
  try {
    const value = await request<Health>("/api/health", undefined, 10_000);
    if (value?.ok !== true) throw new Error("not an Arzi API");
    healthCache = { at: Date.now(), value };
    return value;
  } catch {
    const value: Health = { ok: false, ai: false, provider: null, label: null, model: null, vision: false };
    healthCache = { at: Date.now(), value };
    return value;
  }
}

export type FormPatch = Partial<Pick<FormSchema, "title" | "titleLocal" | "issuer" | "category" | "declaration" | "fields" | "documents">>;

interface ValidateResponse {
  status: "ok" | "clarify";
  value: string;
  native: string | null;
  confidence: Confidence;
  message: Localized | null;
}

export interface BatchCapture {
  id: string;
  value: string;
  native: string | null;
  confidence: Confidence;
}

/** Ask the AI model which fields one utterance answers ("one-breath" input). */
export async function extractBatch(
  fields: FormField[],
  answered: Set<string>,
  transcript: string,
  language: LanguageCode,
  currentFieldId: string | null,
): Promise<BatchCapture[]> {
  const res = await request<{ captured: BatchCapture[] }>(
    "/api/extract-batch",
    {
      method: "POST",
      body: JSON.stringify({
        language,
        transcript,
        currentFieldId,
        fields: fields.map((f) => ({
          id: f.id,
          label: f.label,
          type: f.type,
          required: f.required,
          uppercase: !!f.uppercase,
          answered: answered.has(f.id),
          options: f.options?.map((o) => ({ value: o.value, label: o.label.en })) ?? null,
        })),
      }),
    },
    20_000,
  );
  return res.captured;
}

/** Ask the AI model to interpret one spoken answer. Times out quickly so the conversation never stalls. */
export async function validateWithAi(
  field: FormField,
  transcript: string,
  language: LanguageCode,
  question: string,
  local?: { status: "ok" | "clarify"; value: string },
): Promise<ValidationResult> {
  const res = await request<ValidateResponse>(
    "/api/validate",
    {
      method: "POST",
      body: JSON.stringify({
        language,
        transcript,
        question,
        field: {
          id: field.id,
          label: field.label,
          type: field.type,
          required: field.required,
          uppercase: !!field.uppercase,
          example: field.example ?? null,
          hint: field.hint?.en ?? null,
          options: field.options?.map((o) => ({ value: o.value, label: o.label.en })) ?? null,
        },
        local,
      }),
    },
    20_000,
  );
  return {
    status: res.status,
    value: res.value,
    native: res.native ?? undefined,
    confidence: res.confidence,
    message: res.message ?? undefined,
  };
}

/** Ask the AI model to read a photographed or PDF form into fields. */
export async function extractForm(image: FormImage, language: LanguageCode): Promise<FormPatch> {
  const { mediaType, base64 } = splitDataUrl(image.dataUrl);
  const res = await request<{ form: FormPatch }>("/api/extract", {
    method: "POST",
    body: JSON.stringify({ image: { mediaType, base64 }, language }),
  });
  return res.form;
}

interface LocalizeResponse {
  titleLocal: string | null;
  fields: { id: string; question: string; hint: string | null; options: { value: string; label: string; aliases: string[] }[] | null }[];
  documents: { id: string; label: string }[];
}

/** Translate a form's questions into a language it does not have yet. */
export async function localizeForm(form: FormSchema, language: LanguageCode): Promise<FormPatch> {
  const res = await request<LocalizeResponse>("/api/localize", {
    method: "POST",
    body: JSON.stringify({
      language,
      title: form.title,
      fields: form.fields.map((f) => ({
        id: f.id,
        label: f.label,
        type: f.type,
        question_en: f.question.en,
        hint_en: f.hint?.en ?? null,
        options: f.options?.map((o) => ({ value: o.value, label_en: o.label.en })) ?? null,
      })),
      documents: form.documents.map((d) => ({ id: d.id, label_en: d.label.en })),
    }),
  });

  const byId = new Map(res.fields.map((f) => [f.id, f]));
  const fields: FormField[] = form.fields.map((f) => {
    const loc = byId.get(f.id);
    if (!loc) return f;
    return {
      ...f,
      question: { ...f.question, [language]: loc.question },
      hint: f.hint ? { ...f.hint, ...(loc.hint ? { [language]: loc.hint } : {}) } : f.hint,
      options: f.options?.map((o) => {
        const lo = loc.options?.find((x) => x.value === o.value);
        return lo
          ? { ...o, label: { ...o.label, [language]: lo.label }, aliases: [...(o.aliases ?? []), ...lo.aliases] }
          : o;
      }),
    };
  });
  const docById = new Map(res.documents.map((d) => [d.id, d.label]));
  const documents: RequiredDocument[] = form.documents.map((d) => {
    const label = docById.get(d.id);
    return label ? { ...d, label: { ...d.label, [language]: label } } : d;
  });

  return {
    fields,
    documents,
    titleLocal: res.titleLocal ? { ...(form.titleLocal ?? {}), [language]: res.titleLocal } : form.titleLocal,
  };
}
