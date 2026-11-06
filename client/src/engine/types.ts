import type { Confidence, Localized } from "@/forms/types";

export type Command = "back" | "skip" | "repeat" | "help" | "done";

export interface ValidationResult {
  status: "ok" | "clarify";
  /** Value as it will be written on the form. Empty when clarifying. */
  value: string;
  /** The answer in the user's own script when it differs from `value`. */
  native?: string;
  confidence: Confidence;
  /** Follow-up to speak: a clarification request, or a short confirmation. */
  message?: Localized;
}
