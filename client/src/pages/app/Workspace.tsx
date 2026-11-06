import { useMemo, type ComponentType } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { Stepper } from "./Stepper";
import { IntakeStep } from "./steps/IntakeStep";
import { FieldsStep } from "./steps/FieldsStep";
import { TalkStep } from "./steps/TalkStep";
import { ReviewStep } from "./steps/ReviewStep";
import { ExportStep } from "./steps/Placeholders";
import { useSession, progressOf, type Step } from "@/store/session";

const components: Record<Step, ComponentType> = {
  intake: IntakeStep,
  fields: FieldsStep,
  talk: TalkStep,
  review: ReviewStep,
  export: ExportStep,
};

export default function Workspace() {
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
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <Current />
            </motion.div>
          </AnimatePresence>
        </div>
      </Container>
    </div>
  );
}
