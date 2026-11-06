import { useEffect, useMemo, useState, type ComponentType } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { Stepper } from "./Stepper";
import { IntakeStep } from "./steps/IntakeStep";
import { FieldsStep } from "./steps/FieldsStep";
import { TalkStep } from "./steps/TalkStep";
import { ReviewStep } from "./steps/ReviewStep";
import { ExportStep } from "./steps/ExportStep";
import { useSession, progressOf, type Step } from "@/store/session";
import { getSampleForm } from "@/forms/samples";
import { demoAnswersFor } from "@/forms/samples/demo";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";

const components: Record<Step, ComponentType> = {
  intake: IntakeStep,
  fields: FieldsStep,
  talk: TalkStep,
  review: ReviewStep,
  export: ExportStep,
};

/**
 * Deep links:
 *   /app?form=sample-bank-savings            open a sample at the Fields step
 *   /app?form=sample-bank-savings&lang=kn    ...in Kannada
 *   /app?form=sample-ration-card&demo=1      prefilled answers, straight to Review
 */
function applyDeepLink(params: URLSearchParams): boolean {
  const formId = params.get("form");
  const lang = params.get("lang") as LanguageCode | null;
  const demo = params.get("demo") === "1";
  if (!formId && !lang) return false;

  const s = useSession.getState();
  if (lang && LANGUAGES.some((l) => l.code === lang)) s.setLanguage(lang);
  const form = formId ? getSampleForm(formId) : undefined;
  if (form) {
    s.setForm(form);
    if (demo) {
      for (const a of Object.values(demoAnswersFor(form))) s.setAnswer(a);
      s.setStep(params.get("step") === "print" ? "export" : "review");
    } else {
      s.setStep(params.get("step") === "talk" ? "talk" : "fields");
    }
  }
  return true;
}

function useDeepLink() {
  const [params, setParams] = useSearchParams();
  // Applied synchronously during the first render so the right step paints
  // immediately, with no flash of the intake screen.
  const [applied] = useState(() => applyDeepLink(params));
  useEffect(() => {
    if (applied) setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function Workspace() {
  useDeepLink();
  const { step, form, answers, setStep } = useSession();
  const Current = components[step];
  const { done, total } = progressOf(form, answers);

  const reachable = useMemo(() => {
    const set = new Set<Step>(["intake"]);
    if (form) set.add("fields");
    if (form && form.fields.length > 0) set.add("talk");
    if (done > 0) set.add("review");
    if (done > 0 && done === total) set.add("export");
    return set;
  }, [form, done, total]);

  useEffect(() => {
    document.title = (form ? form.title + " · " : "") + "Arzi";
    return () => {
      document.title = "Arzi — Bolo, arzi taiyaar";
    };
  }, [form]);

  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(50%_80%_at_20%_0%,rgb(224_122_31/0.14),transparent_70%)]"
      />
      <Container className="py-8 sm:py-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Stepper current={step} reachable={reachable} onJump={setStep} />
          {total > 0 && (
            <p className="text-sm text-ink-500" aria-live="polite">
              <strong className="text-ink-900">{done}</strong> of {total} answered
            </p>
          )}
        </div>

        <div className="mt-8 rounded-xl3 bg-paper-50/80 p-5 shadow-soft hairline sm:p-8 lg:p-10">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <Current />
          </motion.div>
        </div>
      </Container>
    </div>
  );
}
