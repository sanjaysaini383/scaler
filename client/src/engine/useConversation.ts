import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Answer, FormField, FormSchema } from "@/forms/types";
import { localized } from "@/forms/types";
import { getLanguage, type LanguageCode } from "@/lib/languages";
import { useSpeechRecognition, useSpeechSynthesis } from "@/voice";
import { useSession } from "@/store/session";
import { detectCommand } from "./commands";
import { matchOption } from "./validate";
import { resolveAnswer, resolveMultiAnswer } from "./answer";
import { cleanSegment, joinNames, shortLabel } from "./multi";
import { checksFor } from "./nudges";
import { phrase, phraseLanguage } from "./phrases";
import type { Command } from "./types";

export type Phase = "idle" | "speaking" | "listening" | "thinking" | "paused" | "finished";

export type TurnKind = "question" | "hint" | "clarify" | "confirm" | "info" | "answer" | "command" | "error" | "check";

export interface Turn {
  id: number;
  role: "arzi" | "user";
  kind: TurnKind;
  text: string;
  lang: LanguageCode;
}

interface Options {
  form: FormSchema;
  language: LanguageCode;
  answers: Record<string, Answer>;
  useAi: boolean;
  /** Start at this field instead of the first unanswered one. */
  startAt?: number | null;
  setAnswer: (a: Answer) => void;
  onFinished: () => void;
}

// `\b` only knows ASCII letters, so Devanagari words get an explicit boundary.
const NEGATIVE = /^(?:(?:no|nahi|nahin|nai|galat|wrong)\b|(?:नहीं|नही|गलत|ना)(?=$|[\s,.!?।]))/i;

let turnSeq = 0;

export function useConversation({ form, language, answers, useAi, startAt, setAnswer, onFinished }: Options) {
  const recognition = useSpeechRecognition();
  const synthesis = useSpeechSynthesis();

  const [index, setIndex] = useState(() => (startAt != null ? startAt : firstUnanswered(form, answers)));
  const [phase, setPhase] = useState<Phase>("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [simInterim, setSimInterim] = useState("");

  const indexRef = useRef(index);
  const runRef = useRef(0);
  const askedChecks = useRef(new Set<string>());
  const fields = form.fields;
  const field: FormField | undefined = fields[index];
  const speechLang = getLanguage(language).speech;
  const pLang = phraseLanguage(language);

  /** Latest answers straight from the store, so async chains never read stale props. */
  const latestAnswers = () => useSession.getState().answers;

  const push = useCallback((role: Turn["role"], kind: TurnKind, text: string, lang: LanguageCode = language) => {
    setTurns((t) => [...t.slice(-60), { id: ++turnSeq, role, kind, text, lang }]);
  }, [language]);

  const say = useCallback(
    async (text: string, lang: LanguageCode, run: number) => {
      if (runRef.current !== run) return;
      setPhase("speaking");
      await synthesis.speak(text, getLanguage(lang).speech);
    },
    [synthesis],
  );

  const questionFor = useCallback(
    (f: FormField): { text: string; lang: LanguageCode } => {
      const text = localized(f.question, language);
      return { text, lang: f.question[language] ? language : "en" };
    },
    [language],
  );

  // ---- the loop ------------------------------------------------------

  const listenForAnswer = useCallback(
    async (run: number) => {
      if (runRef.current !== run) return;
      setPhase("listening");
      try {
        const result = await recognition.listen(speechLang, { timeoutMs: 14_000 });
        if (runRef.current !== run) return;
        await handleUtterance(result.transcript, "voice", run);
      } catch (err) {
        if (runRef.current !== run) return;
        const code = (err as { code?: string }).code;
        if (code === "no-speech" || code === "timeout") {
          push("arzi", "error", phrase("didntHear", pLang), pLang);
          await say(phrase("didntHear", pLang), pLang, run);
          if (runRef.current !== run) return;
          setPhase("paused");
          setNotice(phrase("tapToAnswer", pLang));
        } else {
          const message = (err as { message?: string }).message ?? "Could not listen.";
          push("arzi", "error", message, "en");
          setNotice(message);
          setPhase("paused");
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recognition.listen, speechLang, pLang, push, say],
  );

  const ask = useCallback(
    async (i: number, run: number, opts: { quiet?: boolean } = {}) => {
      const f = fields[i];
      if (!f) return finish(run);
      indexRef.current = i;
      setIndex(i);
      setNotice(null);
      const q = questionFor(f);
      if (!opts.quiet) push("arzi", "question", q.text, q.lang);
      await say(q.text, q.lang, run);
      await listenForAnswer(run);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fields, questionFor, push, say, listenForAnswer],
  );

  const finish = useCallback(
    async (run: number) => {
      if (runRef.current !== run) return;
      push("arzi", "info", phrase("finished", pLang), pLang);
      await say(phrase("finished", pLang), pLang, run);
      if (runRef.current !== run) return;
      setPhase("finished");
      onFinished();
    },
    [push, say, pLang, onFinished],
  );

  /** Move to the next field that still has no answer, wrapping around; finish when none. */
  const advance = useCallback(
    async (run: number) => {
      const a = latestAnswers();
      const from = indexRef.current;
      const isOpen = (f: FormField) => !a[f.id];
      let next = fields.findIndex((f, i) => i > from && isOpen(f));
      if (next === -1) next = fields.findIndex((f) => isOpen(f));
      if (next === -1) return finish(run);
      await ask(next, run);
    },
    [fields, ask, finish],
  );

  const runCommand = useCallback(
    async (cmd: Command, run: number) => {
      const f = fields[indexRef.current];
      push("user", "command", cmd, "en");
      switch (cmd) {
        case "back": {
          if (indexRef.current === 0) {
            await say(phrase("first", pLang), pLang, run);
            return ask(0, run, { quiet: true });
          }
          await say(phrase("back", pLang), pLang, run);
          return ask(indexRef.current - 1, run);
        }
        case "skip": {
          if (f) setAnswer({ fieldId: f.id, value: "", transcript: "", confidence: "low", source: "skipped" });
          await say(phrase("skipped", pLang), pLang, run);
          return advance(run);
        }
        case "repeat":
          return ask(indexRef.current, run, { quiet: true });
        case "help": {
          const hint = f?.hint ? localized(f.hint, language) : phrase("noHint", pLang);
          const hintLang: LanguageCode = f?.hint?.[language] ? language : pLang;
          push("arzi", "hint", hint, hintLang);
          await say(hint, hintLang, run);
          return listenForAnswer(run);
        }
        case "done":
          return finish(run);
      }
    },
    [fields, push, say, pLang, ask, setAnswer, advance, language, listenForAnswer, finish],
  );

  /** After an answer is stored: speak any civic double-check it triggered and act on the reply. */
  const runChecks = useCallback(
    async (f: FormField, run: number): Promise<"retry" | "continue"> => {
      const checks = checksFor(form, latestAnswers(), f.id).filter((c) => !askedChecks.current.has(c.id));
      if (!checks.length) return "continue";
      const check = checks[0];
      askedChecks.current.add(check.id);
      const text = check.text[language] ?? check.text.en;
      const lang: LanguageCode = check.text[language] ? language : "en";
      push("arzi", "check", text, lang);
      await say(text, lang, run);
      if (runRef.current !== run) return "continue";
      setPhase("listening");
      try {
        const reply = await recognition.listen(speechLang, { timeoutMs: 8_000 });
        if (runRef.current !== run) return "continue";
        push("user", "answer", reply.transcript);
        if (NEGATIVE.test(reply.transcript.trim())) {
          askedChecks.current.delete(check.id);
          await say(phrase("checkRetry", pLang), pLang, run);
          return "retry";
        }
        await say(phrase("checkOk", pLang), pLang, run);
      } catch {
        /* no reply: treat as confirmed and move on */
      }
      return "continue";
    },
    [form, language, push, say, recognition, speechLang, pLang],
  );

  const storeCapture = useCallback(
    (f: FormField, value: string, native: string | undefined, confidence: Answer["confidence"], transcript: string, source: Answer["source"]) => {
      setAnswer({ fieldId: f.id, value, transcript, native, confidence, source });
      const shown = native && native !== value ? value + " · " + native : value || "—";
      push("arzi", "confirm", f.label + ": " + shown, "en");
    },
    [setAnswer, push],
  );

  const handleUtterance = useCallback(
    async (transcript: string, source: "voice" | "typed", run: number) => {
      const f = fields[indexRef.current];
      if (!f || runRef.current !== run) return;
      const text = transcript.trim();
      if (!text) return listenForAnswer(run);

      // For choice fields an option wins over a command ("nahi" is an answer).
      const optionFirst = (f.type === "choice" || f.type === "yesno") && f.options && matchOption(f.options, text, language);
      const cmd = optionFirst && optionFirst !== "ambiguous" ? null : detectCommand(text);
      if (cmd) return runCommand(cmd, run);

      push("user", "answer", text);
      setPhase("thinking");

      // 1. One breath, many fields?
      const multi = await resolveMultiAnswer(form, latestAnswers(), f, text, language, { useAi });
      if (runRef.current !== run) return;
      const others = multi.captured.filter((c) => c.field.id !== f.id);
      const mine = multi.captured.find((c) => c.field.id === f.id);

      if (others.length) {
        for (const c of multi.captured) {
          storeCapture(c.field, c.result.value, c.result.native, c.result.confidence, c.segment, source);
        }
        useSession.getState().flashFields(multi.captured.map((c) => c.field.id));
        // The current question may have been answered by the leading words ("Ram Kumar, mobile ...").
        if (!mine && multi.leading) {
          const r = await resolveAnswer(f, multi.leading, language, { useAi, question: localized(f.question, language) });
          if (runRef.current !== run) return;
          if (r.status === "ok" && r.value) {
            storeCapture(f, r.value, r.native, r.confidence, multi.leading, source);
            useSession.getState().flashFields([f.id]);
          }
        }
        const names = joinNames(
          (mine || latestAnswers()[f.id] ? [f, ...others.map((c) => c.field)] : others.map((c) => c.field)).map((x) => shortLabel(x, pLang)),
          pLang,
        );
        await say(phrase("capturedNext", pLang, { list: names }), pLang, run);
        return advance(run);
      }

      // 2. A single answer: use the cleanest slice of what was said.
      const single = mine ? mine.segment : (multi.currentSegment ?? (multi.anchorsFound ? multi.leading || text : cleanSegment(text) || text));
      const result = await resolveAnswer(f, single, language, { useAi, question: localized(f.question, language) });
      if (runRef.current !== run) return;

      if (result.status === "ok") {
        storeCapture(f, result.value, result.native, result.confidence, text, source);
        useSession.getState().flashFields([f.id]);
        const readBack = f.type === "phone" || f.type === "aadhaar" || f.type === "pincode" || f.type === "date";
        await say(readBack ? phrase("okValue", pLang, { v: spell(result.value) }) : phrase("ok", pLang), pLang, run);
        if (runRef.current !== run) return;
        const verdict = await runChecks(f, run);
        if (runRef.current !== run) return;
        if (verdict === "retry") return ask(indexRef.current, run);
        return advance(run);
      }

      const msg = result.message ? (result.message[language] ?? result.message.en) : phrase("didntHear", pLang);
      const msgLang: LanguageCode = result.message?.[language] ? language : "en";
      push("arzi", "clarify", msg, msgLang);
      await say(msg, msgLang, run);
      return listenForAnswer(run);
    },
    [fields, form, language, useAi, push, say, pLang, advance, listenForAnswer, runCommand, storeCapture, runChecks, ask],
  );

  // ---- public controls -------------------------------------------------

  const start = useCallback(async () => {
    const run = ++runRef.current;
    setTurns([]);
    if (startAt != null && startAt < fields.length) return ask(startAt, run);
    const i = firstUnanswered(form, latestAnswers());
    if (i >= fields.length) return finish(run);
    const intro = phrase("intro", pLang, { n: fields.length });
    push("arzi", "info", intro, pLang);
    await say(intro, pLang, run);
    await ask(i, run);
  }, [form, fields.length, startAt, pLang, push, say, ask, finish]);

  const pause = useCallback(() => {
    runRef.current++;
    recognition.abort();
    synthesis.cancel();
    setPhase("paused");
    setNotice(phrase("tapToAnswer", pLang));
  }, [recognition, synthesis, pLang]);

  const resume = useCallback(async () => {
    const run = ++runRef.current;
    setNotice(null);
    await ask(indexRef.current, run);
  }, [ask]);

  const toggle = useCallback(async () => {
    if (phase === "listening") return pause();
    const run = ++runRef.current;
    synthesis.cancel();
    setNotice(null);
    await listenForAnswer(run);
  }, [phase, pause, synthesis, listenForAnswer]);

  const command = useCallback(
    async (cmd: Command) => {
      const run = ++runRef.current;
      recognition.abort();
      synthesis.cancel();
      await runCommand(cmd, run);
    },
    [recognition, synthesis, runCommand],
  );

  const submitText = useCallback(
    async (text: string) => {
      const run = ++runRef.current;
      recognition.abort();
      synthesis.cancel();
      await handleUtterance(text, "typed", run);
    },
    [recognition, synthesis, handleUtterance],
  );

  /** Feed a transcript through the live pipeline as if it had just been heard. */
  const simulate = useCallback(
    async (text: string) => {
      const run = ++runRef.current;
      recognition.abort();
      synthesis.cancel();
      setNotice(null);
      setPhase("listening");
      const perChar = Math.min(28, 1100 / Math.max(1, text.length));
      for (let i = 1; i <= text.length; i++) {
        if (runRef.current !== run) return;
        setSimInterim(text.slice(0, i));
        await new Promise((r) => setTimeout(r, perChar));
      }
      await new Promise((r) => setTimeout(r, 350));
      setSimInterim("");
      if (runRef.current !== run) return;
      await handleUtterance(text, "voice", run);
    },
    [recognition, synthesis, handleUtterance],
  );

  const jumpTo = useCallback(
    async (i: number) => {
      const run = ++runRef.current;
      recognition.abort();
      synthesis.cancel();
      await ask(i, run);
    },
    [recognition, synthesis, ask],
  );

  useEffect(() => {
    return () => {
      runRef.current++;
      recognition.abort();
      synthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progress = useMemo(() => {
    const done = fields.filter((f) => answers[f.id] && answers[f.id].source !== "skipped").length;
    return { done, total: fields.length };
  }, [fields, answers]);

  return {
    field,
    index,
    phase,
    turns,
    notice,
    interim: recognition.interim || simInterim,
    progress,
    voice: { recognitionSupported: recognition.supported, synthesisSupported: synthesis.supported, hasVoice: synthesis.hasVoiceFor(speechLang) },
    start,
    pause,
    resume,
    toggle,
    command,
    submitText,
    simulate,
    jumpTo,
  };
}

function firstUnanswered(form: FormSchema, answers: Record<string, Answer>): number {
  const i = form.fields.findIndex((f) => !answers[f.id]);
  return i === -1 ? form.fields.length : i;
}

/** Read digits one by one so "221101" is spoken as "2 2 1 1 0 1". */
function spell(value: string): string {
  if (/^[\d\s/]+$/.test(value)) return value.replace(/\//g, " ").split("").join(" ").replace(/\s{2,}/g, "  ");
  return value;
}
