import type { AnswerMap, FormField, FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { extractBatch, validateWithClaude } from "./api";
import { parseMultiField, type Captured, type MultiParse } from "./multi";
import type { ValidationResult } from "./types";
import { validateLocally } from "./validate";

export interface ResolveOptions {
  /** Whether the Claude-backed validator may be used. */
  useClaude: boolean;
  /** The question that was asked, for context. */
  question: string;
}

/** Field types the rules engine handles well enough on its own when it is confident. */
const STRUCTURED = new Set<FormField["type"]>(["phone", "pincode", "aadhaar", "date", "money", "number", "choice", "yesno", "email"]);

function violatesHardRule(field: FormField, value: string): boolean {
  if (field.type === "phone" && !/^[6-9]\d{9}$/.test(value)) return true;
  if (field.type === "aadhaar" && value.replace(/\s/g, "").length !== 12) return true;
  if (field.type === "pincode" && !/^\d{6}$/.test(value)) return true;
  if (field.type === "date" && !/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return true;
  if ((field.type === "choice" || field.type === "yesno") && field.options && !field.options.some((o) => o.value === value)) return true;
  return false;
}

/**
 * Turn what the user said into a value for the form.
 *
 * The rules engine always runs first: it is instant, free, and right for
 * digit runs, dates and option matching. Claude takes over for free text
 * (names, addresses, institutions) where spelling and transliteration
 * matter, and whenever the rules were unsure. If Claude is unavailable or
 * slow, the local result stands.
 */
export async function resolveAnswer(
  field: FormField,
  transcript: string,
  language: LanguageCode,
  options: ResolveOptions,
): Promise<ValidationResult> {
  const local = validateLocally(field, transcript, language);
  if (!options.useClaude) return local;

  const confidentStructured = STRUCTURED.has(field.type) && local.status === "ok" && local.confidence === "high";
  if (confidentStructured) return local;

  try {
    const remote = await validateWithClaude(field, transcript, language, options.question, {
      status: local.status,
      value: local.value,
    });
    // Claude must not loosen a hard rule: a 10-digit phone is still 10 digits.
    if (remote.status === "ok" && violatesHardRule(field, remote.value)) return local;
    if (remote.status === "ok" && field.required && !remote.value.trim()) return local;
    return remote;
  } catch {
    return local;
  }
}

/**
 * One utterance, possibly many fields. Rules parse by spoken anchors; when
 * Claude is available and the utterance looks like it carries more than one
 * answer, Claude's reading is merged in. Rules keep the final say on
 * structured fields they were confident about.
 */
export async function resolveMultiAnswer(
  form: FormSchema,
  answers: AnswerMap,
  current: FormField | undefined,
  transcript: string,
  language: LanguageCode,
  options: { useClaude: boolean },
): Promise<MultiParse> {
  const local = parseMultiField(form, answers, current, transcript, language);
  const words = transcript.trim().split(/\s+/).length;
  const looksMulti = local.anchorsFound >= 1 || local.captured.length >= 2 || words >= 8;
  if (!options.useClaude || !looksMulti) return local;

  try {
    const answered = new Set(Object.keys(answers).filter((id) => answers[id].source !== "skipped"));
    const remote = await extractBatch(form.fields, answered, transcript, language, current?.id ?? null);
    const byId = new Map(form.fields.map((f) => [f.id, f]));
    const merged = new Map<string, Captured>(local.captured.map((c) => [c.field.id, c]));

    for (const r of remote) {
      const field = byId.get(r.id);
      if (!field || violatesHardRule(field, r.value)) continue;
      const existing = merged.get(r.id);
      const keepLocal = existing && STRUCTURED.has(field.type) && existing.result.confidence === "high";
      if (keepLocal) continue;
      merged.set(r.id, {
        field,
        segment: existing?.segment ?? transcript,
        result: { status: "ok", value: r.value, native: r.native ?? undefined, confidence: r.confidence },
      });
    }
    return { ...local, captured: [...merged.values()] };
  } catch {
    return local;
  }
}
