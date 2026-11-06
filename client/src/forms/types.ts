import type { LanguageCode } from "@/lib/languages";

/** Text available in English and optionally in other languages. */
export type Localized = Partial<Record<LanguageCode, string>> & { en: string };

export type FieldType =
  | "name"
  | "text"
  | "date"
  | "number"
  | "phone"
  | "pincode"
  | "aadhaar"
  | "email"
  | "address"
  | "choice"
  | "money"
  | "yesno";

export interface FieldOption {
  /** Value written on the form, e.g. "MALE". */
  value: string;
  label: Localized;
  /** Spoken variants in any language or script that should map to this option. */
  aliases?: string[];
}

export interface BoundingBox {
  page: number;
  /** Normalised 0..1 coordinates relative to the page image. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FormField {
  /** Stable identifier, e.g. "full_name". */
  id: string;
  /** Label as printed on the form. */
  label: string;
  type: FieldType;
  required: boolean;
  /** The plain-language question Arzi asks, per language. */
  question: Localized;
  /** Read out when the user asks what the field means. */
  hint?: Localized;
  options?: FieldOption[];
  /** Where the value is written on the uploaded form, when known. */
  bbox?: BoundingBox;
  /** Example value shown as a placeholder. */
  example?: string;
  /** Most Indian forms expect block capitals. */
  uppercase?: boolean;
}

export interface RequiredDocument {
  id: string;
  label: Localized;
  optional?: boolean;
}

export type FormCategory = "bank" | "civic" | "education" | "health" | "welfare" | "other";

export interface FormImage {
  dataUrl: string;
  mediaType: string;
  width?: number;
  height?: number;
}

export interface FormSchema {
  id: string;
  title: string;
  titleLocal?: Partial<Record<LanguageCode, string>>;
  issuer?: string;
  category: FormCategory;
  source: "sample" | "upload";
  description?: string;
  fields: FormField[];
  documents: RequiredDocument[];
  image?: FormImage;
  declaration?: string;
}

export type Confidence = "high" | "medium" | "low";

export interface Answer {
  fieldId: string;
  /** Value as it will be written on the form (formatted, usually Latin script). */
  value: string;
  /** What the user actually said. */
  transcript: string;
  /** The value in the user's own script, when it differs from `value`. */
  native?: string;
  confidence: Confidence;
  source: "voice" | "typed" | "skipped";
}

export type AnswerMap = Record<string, Answer>;

export function localized(text: Localized | undefined, lang: LanguageCode): string {
  if (!text) return "";
  return text[lang] ?? text.en;
}

export function fieldOptionLabel(option: FieldOption, lang: LanguageCode): string {
  return localized(option.label, lang);
}
