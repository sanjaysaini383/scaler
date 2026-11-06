import type { FormField } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import type { ValidationResult } from "./types";
import { validateLocally } from "./validate";

export interface ResolveOptions {
  /** Whether the Claude-backed validator may be used. */
  useClaude: boolean;
  /** The question that was asked, for context. */
  question: string;
}

/**
 * Turn what the user said into a value for the form. The rules engine runs
 * first; when it is unsure and Claude is available, Claude gets a turn.
 * (The Claude path is wired in a later step; for now this is rules only.)
 */
export async function resolveAnswer(
  field: FormField,
  transcript: string,
  language: LanguageCode,
  _options: ResolveOptions,
): Promise<ValidationResult> {
  return validateLocally(field, transcript, language);
}
