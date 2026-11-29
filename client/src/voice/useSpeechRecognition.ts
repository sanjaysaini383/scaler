import { useCallback, useEffect, useRef, useState } from "react";
import { cancelFakeListen, fakeListen, fakeMicEnabled } from "./fakeMic";

export interface RecognitionResult {
  transcript: string;
  alternatives: string[];
  confidence: number;
}

export type RecognitionStatus = "idle" | "starting" | "listening" | "processing";

export interface RecognitionError {
  code: SpeechRecognitionErrorCode | "unsupported" | "timeout";
  message: string;
}

const ERROR_MESSAGES: Record<RecognitionError["code"], string> = {
  "no-speech": "Arzi did not hear anything. Try again, a little closer to the microphone.",
  "audio-capture": "No microphone was found. Check that one is connected and allowed.",
  "not-allowed": "Microphone access was blocked. Allow the microphone for this site and try again.",
  "service-not-allowed": "Speech recognition is not allowed in this browser context.",
  network: "Speech recognition needs an internet connection in this browser.",
  aborted: "Listening was stopped.",
  "bad-grammar": "Speech recognition hit a grammar error.",
  "language-not-supported": "This browser cannot recognise speech in that language yet.",
  unsupported: "This browser has no speech recognition. Use Chrome or Edge on desktop, or Chrome on Android.",
  timeout: "Arzi stopped listening after a while. Tap the microphone to try again.",
};

function getRecognizer(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export function isRecognitionSupported(): boolean {
  return fakeMicEnabled() || getRecognizer() !== null;
}

/**
 * Promise-based wrapper over the browser's SpeechRecognition.
 * `listen(lang)` resolves with the best final transcript, or rejects with a
 * RecognitionError. Interim text is exposed for live captions.
 */
export function useSpeechRecognition() {
  const [status, setStatus] = useState<RecognitionStatus>("idle");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<RecognitionError | null>(null);
  const recRef = useRef<SpeechRecognition | null>(null);
  const supported = isRecognitionSupported();

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  const abort = useCallback(() => {
    recRef.current?.abort();
    recRef.current = null;
    cancelFakeListen();
    setStatus("idle");
    setInterim("");
  }, []);

  const listen = useCallback(
    (lang: string, opts: { timeoutMs?: number } = {}): Promise<RecognitionResult> => {
      const Recognizer = getRecognizer();
      setError(null);
      setInterim("");
      if (fakeMicEnabled()) {
        setStatus("listening");
        return fakeListen((t) => setInterim(t)).then((transcript) => {
          setStatus("idle");
          return { transcript, alternatives: [transcript], confidence: 0.95 };
        });
      }
      if (!Recognizer) {
        const err = { code: "unsupported" as const, message: ERROR_MESSAGES.unsupported };
        setError(err);
        return Promise.reject(err);
      }

      recRef.current?.abort();
      const rec = new Recognizer();
      recRef.current = rec;
      rec.lang = lang;
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 3;

      return new Promise<RecognitionResult>((resolve, reject) => {
        let settled = false;
        let finalResult: RecognitionResult | null = null;
        const timeout = setTimeout(() => {
          if (settled) return;
          rec.abort();
          settle(() => reject({ code: "timeout", message: ERROR_MESSAGES.timeout }));
        }, opts.timeoutMs ?? 12_000);

        const settle = (fn: () => void) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          setStatus("idle");
          setInterim("");
          if (recRef.current === rec) recRef.current = null;
          fn();
        };

        rec.onstart = () => setStatus("listening");
        rec.onspeechend = () => setStatus("processing");
        rec.onresult = (ev) => {
          let interimText = "";
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const result = ev.results[i];
            if (result.isFinal) {
              const alternatives: string[] = [];
              for (let j = 0; j < result.length; j++) alternatives.push(result[j].transcript.trim());
              finalResult = {
                transcript: alternatives[0] ?? "",
                alternatives,
                confidence: result[0]?.confidence ?? 0,
              };
            } else {
              interimText += result[0]?.transcript ?? "";
            }
          }
          if (interimText) setInterim(interimText.trim());
        };
        rec.onerror = (ev) => {
          const err: RecognitionError = { code: ev.error, message: ERROR_MESSAGES[ev.error] ?? ev.message };
          setError(err);
          settle(() => reject(err));
        };
        rec.onend = () => {
          if (finalResult && finalResult.transcript) {
            const r = finalResult;
            settle(() => resolve(r));
          } else {
            const err: RecognitionError = { code: "no-speech", message: ERROR_MESSAGES["no-speech"] };
            setError(err);
            settle(() => reject(err));
          }
        };

        setStatus("starting");
        try {
          rec.start();
        } catch (e) {
          const err: RecognitionError = { code: "aborted", message: e instanceof Error ? e.message : ERROR_MESSAGES.aborted };
          settle(() => reject(err));
        }
      });
    },
    [],
  );

  useEffect(() => () => recRef.current?.abort(), []);

  return { supported, status, interim, error, listen, stop, abort };
}
