import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Answer, FormField, FormSchema } from "@/forms/types";
import { localized } from "@/forms/types";
import { getLanguage, type LanguageCode } from "@/lib/languages";
import { useSpeechRecognition, useSpeechSynthesis } from "@/voice";
import { detectCommand } from "./commands";
import { matchOption } from "./validate";
import { resolveAnswer } from "./answer";
import { phrase, phraseLanguage } from "./phrases";
import type { Command } from "./types";

export type Phase = "idle" | "speaking" | "listening" | "thinking" | "paused" | "finished";

export type TurnKind = "question" | "hint" | "clarify" | "confirm" | "info" | "answer" | "command" | "error";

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
  useClaude: boolean;
  /** Start at this field instead of the first unanswered one. */
  startAt?: number | null;
  setAnswer: (a: Answer) => void;
  onFinished: () => void;
}

let turnSeq = 0;

export function useConversation({ form, language, answers, useClaude, startAt, setAnswer, onFinished }: Options) {
  const recognition = useSpeechRecognition();
  const synthesis = useSpeechSynthesis();

  const [index, setIndex] = useState(() => (startAt != null ? startAt : firstUnanswered(form, answers)));
  const [phase, setPhase] = useState<Phase>("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const indexRef = useRef(index);
  const runRef = useRef(0);
  const fields = form.fields;
  const field: FormField | undefined = fields[index];
  const speechLang = getLanguage(language).speech;
  const pLang = phraseLanguage(language);

  const push = useCallback((role: Turn["role"], kind: TurnKind, text: string, lang: LanguageCode = language) => {
    setTurns((t) => [...t.slice(-40), { id: ++turnSeq, role, kind, text, lang }]);
  }, [language]);

  /** Speak in the chosen language; fall back to English when the text is English. */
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

  // The loop. Each async chain carries the run id it started with and stops
  // silently if the user paused, jumped, or restarted in the meantime.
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

  const advance = useCallback(
    async (run: number) => {
      const next = indexRef.current + 1;
      if (next >= fields.length) return finish(run);
      await ask(next, run);
    },
    [fields.length, ask, finish],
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
      const result = await resolveAnswer(f, text, language, { useClaude, question: localized(f.question, language) });
      if (runRef.current !== run) return;

      if (result.status === "ok") {
        setAnswer({
          fieldId: f.id,
          value: result.value,
          transcript: text,
          native: result.native,
          confidence: result.confidence,
          source,
        });
        const shown = result.native && result.native !== result.value ? result.value + " · " + result.native : result.value || "—";
        push("arzi", "confirm", shown, "en");
        const readBack = f.type === "phone" || f.type === "aadhaar" || f.type === "pincode" || f.type === "date";
        await say(readBack ? phrase("okValue", pLang, { v: spell(result.value) }) : phrase("ok", pLang), pLang, run);
        return advance(run);
      }

      const msg = result.message ? (result.message[language] ?? result.message.en) : phrase("didntHear", pLang);
      const msgLang: LanguageCode = result.message?.[language] ? language : "en";
      push("arzi", "clarify", msg, msgLang);
      await say(msg, msgLang, run);
      return listenForAnswer(run);
    },
    [fields, language, useClaude, push, setAnswer, say, pLang, advance, listenForAnswer, runCommand],
  );

  // ---- public controls -------------------------------------------------

  const start = useCallback(async () => {
    const run = ++runRef.current;
    setTurns([]);
    // Resuming at a chosen field (from Review) skips the greeting.
    if (startAt != null && startAt < fields.length) return ask(startAt, run);
    const i = firstUnanswered(form, answers);
    if (i >= fields.length) return finish(run);
    const intro = phrase("intro", pLang, { n: fields.length });
    push("arzi", "info", intro, pLang);
    await say(intro, pLang, run);
    await ask(i, run);
  }, [form, answers, fields.length, startAt, pLang, push, say, ask, finish]);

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

  /** Tap on the orb: listen now if paused, stop if listening, else repeat. */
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
    interim: recognition.interim,
    progress,
    voice: { recognitionSupported: recognition.supported, synthesisSupported: synthesis.supported, hasVoice: synthesis.hasVoiceFor(speechLang) },
    start,
    pause,
    resume,
    toggle,
    command,
    submitText,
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
