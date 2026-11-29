import { z } from "zod";

/**
 * Shapes that Claude is asked to return. Structured outputs require every
 * property to be present, so optional data is modelled as nullable.
 */

export const LANGUAGE_CODES = ["hi", "en", "kn", "ta", "bn", "te", "mr", "gu"] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  hi: "Hindi",
  en: "English",
  kn: "Kannada",
  ta: "Tamil",
  bn: "Bengali",
  te: "Telugu",
  mr: "Marathi",
  gu: "Gujarati",
};

export const FIELD_TYPES = [
  "name",
  "text",
  "date",
  "number",
  "phone",
  "pincode",
  "aadhaar",
  "email",
  "address",
  "choice",
  "money",
  "yesno",
] as const;

export const FORM_CATEGORIES = ["bank", "civic", "education", "health", "welfare", "other"] as const;

export const OptionOut = z.object({
  value: z.string().describe("Value written on the form, in block capitals, e.g. MALE"),
  label_en: z.string(),
  label_local: z.string().describe("Label in the requested language"),
  aliases: z.array(z.string()).describe("Spoken variants in the requested language, in English, and in Latin transliteration"),
});

/**
 * Asked for fractions of the page (0..1). Some models answer on a 0..1000
 * grid (Gemini's native box format); extract.ts normalises both.
 */
export const BoundingBoxOut = z.object({
  page: z.number().int().min(1),
  x: z.number().min(0),
  y: z.number().min(0),
  w: z.number().min(0),
  h: z.number().min(0),
});
export type BoundingBox = z.infer<typeof BoundingBoxOut>;

export const FieldOut = z.object({
  id: z.string().describe("snake_case identifier, unique within the form"),
  label: z.string().describe("Label exactly as printed on the form"),
  type: z.enum(FIELD_TYPES),
  required: z.boolean(),
  question_en: z.string().describe("Plain, friendly question a clerk would ask, in English"),
  question_local: z.string().describe("The same question in the requested language, in its native script"),
  hint_en: z.string().nullable().describe("Short explanation for a confusing field, or null"),
  hint_local: z.string().nullable(),
  options: z.array(OptionOut).nullable().describe("Only for choice and yesno fields"),
  uppercase: z.boolean().describe("True when the form expects block capitals"),
  example: z.string().nullable(),
  bbox: BoundingBoxOut.nullable().describe("Normalised box where the answer is written, or null"),
});

export const DocumentOut = z.object({
  id: z.string(),
  label_en: z.string(),
  label_local: z.string(),
  optional: z.boolean(),
});

export const ExtractionOut = z.object({
  title: z.string(),
  title_local: z.string().nullable(),
  issuer: z.string().nullable(),
  category: z.enum(FORM_CATEGORIES),
  declaration: z.string().nullable(),
  fields: z.array(FieldOut),
  documents: z.array(DocumentOut),
});
export type Extraction = z.infer<typeof ExtractionOut>;

export const LocalizedFieldOut = z.object({
  id: z.string(),
  question_local: z.string(),
  hint_local: z.string().nullable(),
  options: z
    .array(z.object({ value: z.string(), label_local: z.string(), aliases: z.array(z.string()) }))
    .nullable(),
});

export const LocalizationOut = z.object({
  title_local: z.string().nullable(),
  fields: z.array(LocalizedFieldOut),
  documents: z.array(z.object({ id: z.string(), label_local: z.string() })),
});
export type Localization = z.infer<typeof LocalizationOut>;

export const ValidationOut = z.object({
  status: z.enum(["ok", "clarify"]),
  value: z.string().describe("Value to write on the form, formatted; empty when clarifying"),
  native: z.string().nullable().describe("The answer in the user's own script when it differs from value"),
  confidence: z.enum(["high", "medium", "low"]),
  message_local: z.string().nullable().describe("Short spoken follow-up in the user's language, only when clarifying"),
  message_en: z.string().nullable(),
});
export type Validation = z.infer<typeof ValidationOut>;

export const ValidateRequest = z.object({
  language: z.enum(LANGUAGE_CODES),
  transcript: z.string().min(1).max(600),
  question: z.string(),
  field: z.object({
    id: z.string(),
    label: z.string(),
    type: z.enum(FIELD_TYPES),
    required: z.boolean(),
    uppercase: z.boolean().optional(),
    example: z.string().nullable().optional(),
    hint: z.string().nullable().optional(),
    options: z.array(z.object({ value: z.string(), label: z.string() })).nullable().optional(),
  }),
  /** What the offline rules engine made of it, for Claude to confirm or correct. */
  local: z.object({ status: z.enum(["ok", "clarify"]), value: z.string() }).optional(),
});

export const BatchOut = z.object({
  captured: z.array(
    z.object({
      id: z.string().describe("Field id from the request"),
      value: z.string().describe("Formatted value to write on the form"),
      native: z.string().nullable(),
      confidence: z.enum(["high", "medium", "low"]),
    }),
  ),
  leftover: z.string().nullable().describe("Any part of the transcript that did not answer a field, or null"),
});
export type Batch = z.infer<typeof BatchOut>;

export const BatchRequest = z.object({
  language: z.enum(LANGUAGE_CODES),
  transcript: z.string().min(1).max(1200),
  currentFieldId: z.string().nullable(),
  fields: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.enum(FIELD_TYPES),
      required: z.boolean(),
      uppercase: z.boolean().optional(),
      answered: z.boolean().optional(),
      options: z.array(z.object({ value: z.string(), label: z.string() })).nullable().optional(),
    }),
  ),
});

/** Request bodies. */
export const ExtractRequest = z.object({
  image: z.object({
    mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
    base64: z.string().min(16),
  }),
  language: z.enum(LANGUAGE_CODES),
});

export const LocalizeRequest = z.object({
  language: z.enum(LANGUAGE_CODES),
  title: z.string(),
  fields: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      type: z.enum(FIELD_TYPES),
      question_en: z.string(),
      hint_en: z.string().nullable(),
      options: z.array(z.object({ value: z.string(), label_en: z.string() })).nullable(),
    }),
  ),
  documents: z.array(z.object({ id: z.string(), label_en: z.string() })),
});
