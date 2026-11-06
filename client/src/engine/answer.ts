import type { FormField } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { validateWithClaude } from "./api";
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
    if (remote.status === "ok" && field.type === "phone" && !/^[6-9]\d{9}$/.test(remote.value)) return local;
    if (remote.status === "ok" && field.type === "aadhaar" && remote.value.replace(/\s/g, "").length !== 12) return local;
    if (remote.status === "ok" && field.type === "pincode" && !/^\d{6}$/.test(remote.value)) return local;
    if (remote.status === "ok" && field.required && !remote.value.trim()) return local;
    return remote;
  } catch {
    return local;
  }
}
