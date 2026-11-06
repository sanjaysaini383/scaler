import type { AnswerMap, FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";

/** Machine-readable record of the session, with both scripts preserved. */
export function buildSessionJson(form: FormSchema, answers: AnswerMap, language: LanguageCode): string {
  const record = {
    arzi: { version: 1, generatedAt: new Date().toISOString(), language },
    form: {
      id: form.id,
      title: form.title,
      issuer: form.issuer ?? null,
      category: form.category,
      source: form.source,
    },
    answers: form.fields.map((f) => {
      const a = answers[f.id];
      return {
        field: f.id,
        label: f.label,
        type: f.type,
        value: a && a.source !== "skipped" ? a.value : null,
        native: a?.native ?? null,
        transcript: a?.transcript ?? null,
        confidence: a?.confidence ?? null,
        source: a?.source ?? "unanswered",
      };
    }),
    documents: form.documents.map((d) => ({ id: d.id, label: d.label.en, optional: !!d.optional })),
  };
  return JSON.stringify(record, null, 2);
}
