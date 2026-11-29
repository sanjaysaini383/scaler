import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mic, Pencil, Volume2, Square, AlertCircle, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FieldTypeIcon } from "@/components/ui/FieldTypeIcon";
import type { FormField } from "@/forms/types";
import { getLanguage } from "@/lib/languages";
import { useSession } from "@/store/session";
import { useSpeechSynthesis } from "@/voice";
import { phrase, phraseLanguage } from "@/engine/phrases";
import { computeNudges } from "@/engine/nudges";
import { NudgeList } from "@/components/NudgeList";
import { cn } from "@/lib/cn";

type RowStatus = "answered" | "skipped" | "missing";

function statusOf(field: FormField, answers: ReturnType<typeof useSession.getState>["answers"]): RowStatus {
  const a = answers[field.id];
  if (!a) return "missing";
  if (a.source === "skipped") return "skipped";
  return "answered";
}

export function ReviewStep() {
  const { form, language, answers, setAnswer, setStep, setResumeAt } = useSession();
  const synth = useSpeechSynthesis();
  const [reading, setReading] = useState(false);
  const stopRef = useRef(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  if (!form) return null;
  const lang = getLanguage(language);
  const pLang = phraseLanguage(language);
  const rows = form.fields.map((f) => ({ field: f, answer: answers[f.id], status: statusOf(f, answers) }));
  const missingRequired = rows.filter((r) => r.field.required && r.status !== "answered");
  const complete = missingRequired.length === 0;
  const nudges = computeNudges(form, answers);

  const reAsk = (index: number) => {
    synth.cancel();
    setResumeAt(index);
    setStep("talk");
  };

  const startEdit = (field: FormField) => {
    setEditing(field.id);
    setDraft(answers[field.id]?.value ?? "");
  };

  const saveEdit = (field: FormField) => {
    const value = field.uppercase ? draft.trim().toUpperCase() : draft.trim();
    setAnswer({ fieldId: field.id, value, transcript: draft, confidence: "high", source: "typed" });
    setEditing(null);
  };

  const readBack = async () => {
    if (reading) {
      stopRef.current = true;
      synth.cancel();
      setReading(false);
      return;
    }
    stopRef.current = false;
    setReading(true);
    for (const r of rows) {
      if (stopRef.current) break;
      await synth.speak(r.field.label + ".", "en-IN", { rate: 1 });
      if (stopRef.current) break;
      if (r.status === "answered") {
        const spoken = r.answer.native ?? r.answer.value;
        await synth.speak(spoken || (pLang === "hi" ? "खाली" : "blank"), r.answer.native ? lang.speech : "en-IN");
      } else {
        await synth.speak(pLang === "hi" ? "छोड़ा गया" : "skipped", getLanguage(pLang).speech);
      }
    }
    setReading(false);
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge tone={complete ? "leaf" : "saffron"}>{complete ? "Ready to print" : missingRequired.length + " required answers missing"}</Badge>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Let us check everything</h2>
          <p className="mt-1 text-ink-700">Tap the mic on any row to answer it again by voice, or the pencil to correct it.</p>
        </div>
        <Button variant={reading ? "danger" : "indigo"} leading={reading ? <Square className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />} onClick={() => void readBack()} disabled={!synth.supported}>
          {reading ? "Stop reading" : "Read it all back"}
        </Button>
      </div>

      <NudgeList
        nudges={nudges}
        language={language}
        className="mt-6"
        onFix={(fieldId) => {
          const i = form.fields.findIndex((f) => f.id === fieldId);
          if (i >= 0) reAsk(i);
        }}
      />

      <ol className="mt-6 divide-y divide-paper-300 overflow-hidden rounded-xl3 bg-paper-50 hairline">
        {rows.map(({ field, answer, status }, i) => (
          <li key={field.id} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center", status === "missing" && field.required && "bg-rose-100/40")}>
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
                  status === "answered" && "bg-leaf-100 text-leaf-700",
                  status === "skipped" && "bg-paper-200 text-ink-500",
                  status === "missing" && "bg-rose-100 text-rose-600",
                )}
                aria-label={status}
              >
                {status === "answered" ? <Check className="size-4" aria-hidden /> : status === "skipped" ? <SkipForward className="size-4" aria-hidden /> : <AlertCircle className="size-4" aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-500">
                  <FieldTypeIcon type={field.type} className="size-3.5" />
                  {field.label}
                  {!field.required && <span className="normal-case tracking-normal text-ink-300">optional</span>}
                </p>
                {editing === field.id ? (
                  <form
                    className="mt-1 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveEdit(field);
                    }}
                  >
                    <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} className="h-10 flex-1 rounded-full bg-white px-4 font-mono text-[15px] hairline" aria-label={"Edit " + field.label} />
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
                      Cancel
                    </Button>
                  </form>
                ) : (
                  <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3">
                    <span className={cn("font-mono text-lg font-semibold tracking-wide", status !== "answered" && "text-ink-300")}>
                      {status === "answered" ? answer.value || "—" : status === "skipped" ? "skipped" : "not answered"}
                    </span>
                    {answer?.native && answer.native !== answer.value && (
                      <span lang={language} className="font-indic text-ink-500">
                        {answer.native}
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>
            <div className="flex shrink-0 gap-2 sm:pl-4">
              <Button size="sm" variant="secondary" leading={<Mic className="size-4" aria-hidden />} onClick={() => reAsk(i)}>
                Re-ask
              </Button>
              <Button size="sm" variant="ghost" leading={<Pencil className="size-4" aria-hidden />} onClick={() => startEdit(field)} aria-label={"Edit " + field.label}>
                Edit
              </Button>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" leading={<ArrowLeft className="size-4" aria-hidden />} onClick={() => setStep("talk")}>
          Back to talking
        </Button>
        <Button size="lg" disabled={!complete} trailing={<ArrowRight className="size-5" aria-hidden />} onClick={() => setStep("export")}>
          {complete ? "Make the printable form" : phrase("tapToAnswer", pLang)}
        </Button>
      </div>
    </div>
  );
}
