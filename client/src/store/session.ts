import { create } from "zustand";
import type { Answer, AnswerMap, FormSchema } from "@/forms/types";
import { DEFAULT_LANGUAGE, type LanguageCode } from "@/lib/languages";

export type Step = "intake" | "fields" | "talk" | "review" | "export";

export const STEPS: { id: Step; label: string }[] = [
  { id: "intake", label: "Form" },
  { id: "fields", label: "Fields" },
  { id: "talk", label: "Talk" },
  { id: "review", label: "Review" },
  { id: "export", label: "Print" },
];

export type EngineKind = "unknown" | "local" | "ai";

interface SessionState {
  language: LanguageCode;
  form: FormSchema | null;
  answers: AnswerMap;
  step: Step;
  engine: EngineKind;
  /** Human name of the AI provider in use, e.g. "Gemini". */
  engineLabel: string | null;
  extracting: boolean;
  /** Progress line shown while a form is being read, e.g. "Reading text on this device… 40%". */
  extractNote: string | null;
  error: string | null;
  /** Field index the Talk step should jump to next (set by Review's re-ask). */
  resumeAt: number | null;
  /** Fields just captured by voice, keyed by id with a timestamp, for highlight animations. */
  flash: Record<string, number>;

  setLanguage: (language: LanguageCode) => void;
  setResumeAt: (index: number | null) => void;
  flashFields: (ids: string[]) => void;
  setForm: (form: FormSchema | null) => void;
  patchForm: (patch: Partial<FormSchema>) => void;
  setStep: (step: Step) => void;
  setAnswer: (answer: Answer) => void;
  clearAnswer: (fieldId: string) => void;
  setEngine: (engine: EngineKind, label?: string | null) => void;
  setExtractNote: (note: string | null) => void;
  setExtracting: (extracting: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initial = {
  language: DEFAULT_LANGUAGE,
  form: null,
  answers: {},
  step: "intake" as Step,
  engine: "unknown" as EngineKind,
  engineLabel: null as string | null,
  extracting: false,
  extractNote: null as string | null,
  error: null,
  resumeAt: null,
  flash: {},
};

export const useSession = create<SessionState>((set) => ({
  ...initial,

  setLanguage: (language) => set({ language }),
  setResumeAt: (resumeAt) => set({ resumeAt }),
  flashFields: (ids) =>
    set((s) => {
      const now = Date.now();
      const flash = { ...s.flash };
      for (const id of ids) flash[id] = now;
      return { flash };
    }),
  setForm: (form) => set({ form, answers: {}, error: null }),
  patchForm: (patch) => set((s) => (s.form ? { form: { ...s.form, ...patch } } : {})),
  setStep: (step) => set({ step }),
  setAnswer: (answer) => set((s) => ({ answers: { ...s.answers, [answer.fieldId]: answer } })),
  clearAnswer: (fieldId) =>
    set((s) => {
      const next = { ...s.answers };
      delete next[fieldId];
      return { answers: next };
    }),
  setEngine: (engine, label = null) => set({ engine, engineLabel: label }),
  setExtractNote: (extractNote) => set({ extractNote }),
  setExtracting: (extracting) => set({ extracting }),
  setError: (error) => set({ error }),
  reset: () => set({ ...initial }),
}));

/** Index of a step in the flow, for progress and navigation. */
export function stepIndex(step: Step): number {
  return STEPS.findIndex((s) => s.id === step);
}

/** How many required fields have an answer. */
export function progressOf(form: FormSchema | null, answers: AnswerMap): { done: number; total: number } {
  if (!form) return { done: 0, total: 0 };
  const total = form.fields.length;
  const done = form.fields.filter((f) => answers[f.id] && answers[f.id].source !== "skipped").length;
  return { done, total };
}
