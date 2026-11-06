import { useEffect } from "react";
import { extractForm, getHealth, localizeForm } from "./api";
import { useSession } from "@/store/session";

/**
 * Gets the active form ready to talk about:
 *  - checks whether the API (and Claude) is reachable and records the engine,
 *  - reads an uploaded photo/PDF into fields,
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
      const { setEngine, setExtracting, setError, patchForm } = useSession.getState();
      const health = await getHealth();
      if (cancelled) return;
      setEngine(health.claude ? "claude" : "local");

      const form = useSession.getState().form;
      if (!form) return;

      // 1. Uploaded form that has not been read yet.
      if (form.source === "upload" && form.fields.length === 0 && form.image) {
        if (!health.claude) {
          setExtracting(false);
          setError(
            health.ok
              ? "Reading a photographed form needs an Anthropic API key on the Arzi server. Add ANTHROPIC_API_KEY to server/.env, or try a sample form."
              : "The Arzi API is not running, so this photo cannot be read. Start it with `npm run dev`, or try a sample form.",
          );
          return;
        }
        setExtracting(true);
        try {
          const patch = await extractForm(form.image, language);
          if (cancelled) return;
          patchForm(patch);
          setError(null);
        } catch (e) {
          if (cancelled) return;
          setError(e instanceof Error ? e.message : "Arzi could not read this form.");
        } finally {
          if (!cancelled) setExtracting(false);
        }
        return;
      }

      // 2. Form has fields but not in this language: localise if Claude is available.
      const missing = form.fields.some((f) => !f.question[language]);
      if (missing && health.claude) {
        try {
          const patch = await localizeForm(form, language);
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
