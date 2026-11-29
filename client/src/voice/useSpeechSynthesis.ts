import { useCallback, useEffect, useRef, useState } from "react";
import { fakeMicEnabled, fakeSpeakMs, logEvent } from "./fakeMic";

export function isSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/**
 * Choose the most suitable installed voice for a BCP-47 tag. Exact match
 * first (hi-IN), then language prefix (hi), preferring local/natural voices.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const norm = (s: string) => s.toLowerCase().replace("_", "-");
  const want = norm(lang);
  const prefix = want.split("-")[0];
  const score = (v: SpeechSynthesisVoice) => {
    const l = norm(v.lang);
    let s = 0;
    if (l === want) s += 100;
    else if (l.startsWith(prefix + "-") || l === prefix) s += 50;
    else return -1;
    if (/natural|neural|online|google/i.test(v.name)) s += 10;
    if (v.localService) s += 2;
    return s;
  };
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const s = score(v);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  return best;
}

export function useSpeechSynthesis() {
  const supported = isSynthesisSupported();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const currentRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!supported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [supported]);

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    currentRef.current = null;
    setSpeaking(false);
  }, [supported]);

  /** Speak text in a language. Resolves when the utterance ends or is cancelled. */
  const speak = useCallback(
    (text: string, lang: string, opts: { rate?: number } = {}): Promise<void> => {
      if (!text.trim()) return Promise.resolve();
      if (fakeMicEnabled()) {
        // Scripted demo: speak on a predictable clock and log it for the edit.
        logEvent("speak", text);
        setSpeaking(true);
        return new Promise<void>((resolve) =>
          setTimeout(() => {
            setSpeaking(false);
            resolve();
          }, fakeSpeakMs(text)),
        );
      }
      if (!supported) return Promise.resolve();
      window.speechSynthesis.cancel();
      return new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        u.rate = opts.rate ?? 0.95;
        u.pitch = 1;
        const voice = pickVoice(window.speechSynthesis.getVoices(), lang);
        if (voice) u.voice = voice;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          if (currentRef.current === u) currentRef.current = null;
          setSpeaking(false);
          resolve();
        };
        u.onend = finish;
        u.onerror = finish;
        // Safety net: some engines never fire onend for unsupported languages.
        const words = text.split(/\s+/).length;
        setTimeout(finish, Math.max(4000, words * 900));
        currentRef.current = u;
        setSpeaking(true);
        window.speechSynthesis.speak(u);
      });
    },
    [supported],
  );

  const hasVoiceFor = useCallback((lang: string) => fakeMicEnabled() || pickVoice(voices, lang) !== null, [voices]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return { supported, voices, speaking, speak, cancel, hasVoiceFor };
}
