import { useEffect } from "react";
import { ApiError, extractForm, getHealth, localizeForm, type FormPatch } from "./api";
import { ocrFormImage } from "./ocr";
import { detectFields } from "@/forms/detect";
import type { FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { useSession } from "@/store/session";

/** Read a photo on this device: Tesseract OCR, then the offline field detector. */
async function readOnDevice(form: FormSchema, language: LanguageCode, note: (s: string | null) => void): Promise<FormPatch> {
  const page = await ocrFormImage(form.image!, language, (label, pct) => note(label + (pct > 0 && pct < 100 ? " · " + pct + "%" : "")));
  note("Finding the fields");
  const found = detectFields(page.lines, page, form.title);
  if (found.fields.length < 2) {
    throw new Error(
      "Arzi could only find " +
        found.fields.length +
        " field" +
        (found.fields.length === 1 ? "" : "s") +
        " on this photo. Try a straighter, brighter photo of the printed form, or pick a sample form.",
    );
  }
  return { title: found.title, category: found.category, fields: found.fields, documents: found.documents };
}

/**
 * Gets the active form ready to talk about:
 *  - checks whether the API is reachable and which AI model (if any) it has,
 *  - reads an uploaded photo/PDF into fields: with the AI model when it can
 *    see images, otherwise on this device with OCR,
 *  - fills in questions for a language the form does not have yet.
 *
 * Keyed on form id and language so switching either re-runs it.
 */
export function useFormPreparation() {
  const formId = useSession((s) => s.form?.id);
  const language = useSession((s) => s.language);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { setEngine, setExtracting, setExtractNote, setError, patchForm } = useSession.getState();
      const health = await getHealth();
      if (cancelled) return;
      setEngine(health.ai ? "ai" : "local", health.label);

      const form = useSession.getState().form;
      if (!form) return;
      const note = (s: string | null) => !cancelled && setExtractNote(s);

      // 1. Uploaded form that has not been read yet.
      if (form.source === "upload" && form.fields.length === 0 && form.image) {
        setExtracting(true);
        setError(null);
        try {
          let patch: FormPatch | null = null;
          if (health.ai && health.vision) {
            try {
              note((health.label ?? "AI") + " is reading the form");
              patch = await extractForm(form.image, language);
            } catch (e) {
              // A provider without vision, a rate limit or a bad key should not end the demo.
              if (form.image.mediaType === "application/pdf") throw e;
              const why = e instanceof ApiError ? e.message : "the AI model was unavailable";
              note("Falling back to reading on this device (" + why + ")");
              patch = null;
            }
          }
          if (!patch) patch = await readOnDevice(form, language, note);
          if (cancelled) return;
          patchForm({ ...patch, title: patch.title || form.title });
          setError(null);
        } catch (e) {
          if (cancelled) return;
          setError(e instanceof Error ? e.message : "Arzi could not read this form.");
        } finally {
          if (!cancelled) {
            setExtracting(false);
            setExtractNote(null);
          }
        }
      }

      // 2. Form has fields but not in this language: localise when an AI model is available.
      const current = useSession.getState().form;
      if (!current || cancelled) return;
      const missing = current.fields.some((f) => !f.question[language]);
      if (missing && health.ai) {
        try {
          const patch = await localizeForm(current, language);
          if (cancelled) return;
          patchForm(patch);
        } catch {
          /* fall back to English questions; the UI says so */
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [formId, language]);
}
