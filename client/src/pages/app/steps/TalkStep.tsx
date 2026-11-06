import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CornerUpLeft, HelpCircle, Keyboard, Pause, Play, RotateCcw, SkipForward, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { MicOrb } from "@/components/ui/MicOrb";
import { FieldTypeIcon } from "@/components/ui/FieldTypeIcon";
import { localized } from "@/forms/types";
import { getLanguage } from "@/lib/languages";
import { useSession } from "@/store/session";
import { useConversation, type Turn } from "@/engine/useConversation";
import { getVoiceSupport } from "@/voice";
import { cn } from "@/lib/cn";

const orbLabels = {
  idle: "Tap to begin",
  speaking: "Arzi is speaking…",
  listening: "Listening… speak now",
  thinking: "Thinking…",
  paused: "Paused. Tap the mic to answer",
  finished: "All done",
};

function TurnBubble({ turn }: { turn: Turn }) {
  const arzi = turn.role === "arzi";
  const tone =
    turn.kind === "confirm"
      ? "bg-leaf-100 text-leaf-700"
      : turn.kind === "error" || turn.kind === "clarify"
        ? "bg-rose-100 text-rose-600"
        : turn.kind === "hint" || turn.kind === "info"
          ? "bg-paper-200 text-ink-700"
          : arzi
            ? "bg-indigo-100/70 text-indigo-900"
            : "bg-saffron-100 text-saffron-700";
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex", arzi ? "justify-start" : "justify-end")}
    >
      <p
        lang={turn.lang}
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
          arzi ? "rounded-tl-sm" : "rounded-tr-sm",
          turn.kind === "command" && "italic",
          turn.kind === "confirm" && "font-mono font-semibold tracking-wide",
          tone,
        )}
      >
        {turn.kind === "confirm" && <Check className="mr-1 inline size-3.5" aria-hidden />}
        {turn.kind === "command" ? "“" + turn.text + "”" : turn.text}
      </p>
    </motion.li>
  );
}

export function TalkStep() {
  const { form, language, answers, engine, resumeAt, setResumeAt, setAnswer, setStep } = useSession();
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [started, setStarted] = useState(resumeAt != null);
  const logRef = useRef<HTMLOListElement>(null);
  const support = getVoiceSupport();

  const convo = useConversation({
    form: form!,
    language,
    answers,
    useClaude: engine === "claude",
    startAt: resumeAt,
    setAnswer,
    onFinished: () => setTimeout(() => setStep("review"), 600),
  });

  // Arriving from Review's "re-ask": begin on that field straight away.
  useEffect(() => {
    if (resumeAt == null) return;
    setResumeAt(null);
    void convo.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [convo.turns.length]);

  // Space toggles the mic when the user is not typing; Escape pauses.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.code === "Space" && started) {
        e.preventDefault();
        void convo.toggle();
      } else if (e.key === "Escape" && started) {
        convo.pause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, convo]);

  if (!form || !convo.field) return null;
  const field = convo.field;
  const lang = getLanguage(language);
  const qLang = field.question[language] ? language : "en";
  const answered = answers[field.id];

  const begin = () => {
    setStarted(true);
    void convo.start();
  };

  const onTyped = (e: FormEvent) => {
    e.preventDefault();
    if (!typed.trim()) return;
    void convo.submitText(typed);
    setTyped("");
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge tone="indigo">
              Question {convo.index + 1} of {form.fields.length}
            </Badge>
            <span className="flex items-center gap-1.5 text-sm text-ink-500">
              <FieldTypeIcon type={field.type} className="size-4" />
              {field.label}
            </span>
          </div>
          <Badge tone="paper">{lang.native}</Badge>
        </div>

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-300">
          <motion.div
            className="h-full rounded-full bg-saffron-500"
            animate={{ width: ((convo.progress.done / Math.max(1, convo.progress.total)) * 100).toFixed(1) + "%" }}
            transition={{ duration: 0.4 }}
          />
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={field.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="mt-8 min-h-[7rem]"
          >
            <p lang={qLang} className={cn("text-balance text-3xl font-semibold leading-snug sm:text-4xl", qLang !== "en" && "font-indic")}>
              {localized(field.question, language)}
            </p>
            {field.hint && (
              <button
                type="button"
                onClick={() => void convo.command("help")}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline"
              >
                <HelpCircle className="size-4" aria-hidden /> What does this mean?
              </button>
            )}
            {answered && answered.source !== "skipped" && (
              <p className="mt-3 text-sm text-ink-500">
                Current answer: <span className="font-mono font-semibold text-ink-900">{answered.value || "—"}</span>
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-col items-center">
          {!started ? (
            <div className="flex flex-col items-center gap-4">
              <MicOrb state="idle" onClick={begin} label="Tap to begin" disabled={!!support.blocker && !support.recognition} />
              <Button size="lg" leading={<Play className="size-5" aria-hidden />} onClick={begin} disabled={!support.recognition}>
                Start the conversation
              </Button>
            </div>
          ) : (
            <MicOrb state={convo.phase} onClick={() => void convo.toggle()} label={convo.notice ?? orbLabels[convo.phase]} />
          )}

          <p className="mt-3 min-h-6 text-center text-lg text-ink-700" aria-live="polite">
            {convo.interim && <span className="italic">“{convo.interim}”</span>}
          </p>
        </div>

        {support.blocker && (
          <div className="mt-6 flex items-start gap-3 rounded-xl2 bg-rose-100 p-4 text-sm text-rose-600">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>{support.blocker} You can still type answers below.</p>
          </div>
        )}
        {!support.blocker && !convo.voice.hasVoice && (
          <p className="mt-6 text-center text-sm text-ink-500">
            No {lang.name} voice is installed on this device, so questions may be read in another accent. They are always shown as text.
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <Button variant="secondary" size="sm" leading={<CornerUpLeft className="size-4" aria-hidden />} onClick={() => void convo.command("back")} disabled={!started}>
            Back <span className="font-indic text-ink-500">पीछे</span>
          </Button>
          <Button variant="secondary" size="sm" leading={<RotateCcw className="size-4" aria-hidden />} onClick={() => void convo.command("repeat")} disabled={!started}>
            Repeat <span className="font-indic text-ink-500">दोबारा</span>
          </Button>
          <Button variant="secondary" size="sm" leading={<SkipForward className="size-4" aria-hidden />} onClick={() => void convo.command("skip")} disabled={!started}>
            Skip <span className="font-indic text-ink-500">छोड़ो</span>
          </Button>
          {started && convo.phase !== "paused" && convo.phase !== "finished" ? (
            <Button variant="ghost" size="sm" leading={<Pause className="size-4" aria-hidden />} onClick={convo.pause}>
              Pause
            </Button>
          ) : started ? (
            <Button variant="ghost" size="sm" leading={<Play className="size-4" aria-hidden />} onClick={() => void convo.resume()}>
              Resume
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" leading={<Keyboard className="size-4" aria-hidden />} onClick={() => setTyping((v) => !v)}>
            Type instead
          </Button>
        </div>

        {typing && (
          <form onSubmit={onTyped} className="mx-auto mt-4 flex max-w-md gap-2">
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={field.example ? "e.g. " + field.example : "Type your answer"}
              className="h-11 flex-1 rounded-full bg-paper-50 px-4 text-[15px] hairline focus:bg-white"
              aria-label="Type your answer"
            />
            <Button type="submit" size="md">
              Send
            </Button>
          </form>
        )}
      </div>

      <aside className="flex min-h-[22rem] flex-col rounded-xl3 bg-paper-200/60 p-4 lg:max-h-[34rem]">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-500">Conversation</p>
        <ol ref={logRef} className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {convo.turns.length === 0 && (
            <li className="px-1 text-sm text-ink-500">Arzi will ask, you answer. Everything said appears here.</li>
          )}
          {convo.turns.map((t) => (
            <TurnBubble key={t.id} turn={t} />
          ))}
        </ol>
        <div className="mt-3 flex items-center justify-between border-t border-paper-300 pt-3">
          <Button variant="ghost" size="sm" leading={<ArrowLeft className="size-4" aria-hidden />} onClick={() => setStep("fields")}>
            Fields
          </Button>
          <Button variant="indigo" size="sm" trailing={<ArrowRight className="size-4" aria-hidden />} onClick={() => setStep("review")} disabled={convo.progress.done === 0}>
            Review answers
          </Button>
        </div>
      </aside>
    </div>
  );
}
