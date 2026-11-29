/**
 * A scripted microphone for recording demos and automated tests.
 *
 * Enabled with `?fakemic=1`. While on, every `listen()` waits for text
 * pushed with `window.__arziHear("…")`, streams it as live captions, and
 * resolves it as the recognised utterance, so scripted speech travels the
 * same path as real speech (answers, commands and mid-conversation
 * double-checks alike). Speech synthesis is replaced by a timer so a
 * headless browser speaks on a predictable clock; `window.__arziEvents`
 * records what happened when, for syncing audio in an edit.
 */

type Pending = { resolve: (text: string) => void; onInterim: (text: string) => void };

interface FakeMicWindow {
  __arziHear?: (text: string, durationMs?: number) => Promise<boolean>;
  __arziEvents?: { t: number; type: string; text?: string }[];
  __arziSpeakMs?: Record<string, number>;
}

let enabled: boolean | null = null;
let pending: Pending | null = null;

export function fakeMicEnabled(): boolean {
  if (enabled === null) {
    try {
      enabled = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fakemic") === "1";
      if (enabled) sessionStorage.setItem("arzi-fakemic", "1");
      else enabled = typeof window !== "undefined" && sessionStorage.getItem("arzi-fakemic") === "1";
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

function w(): FakeMicWindow {
  return window as unknown as FakeMicWindow;
}

export function logEvent(type: string, text?: string) {
  if (!fakeMicEnabled()) return;
  const events = (w().__arziEvents ??= []);
  events.push({ t: Math.round(performance.now()), type, text });
}

/** Wait for the next scripted utterance. */
export function fakeListen(onInterim: (text: string) => void): Promise<string> {
  logEvent("listen");
  return new Promise((resolve) => {
    pending = { resolve, onInterim };
  });
}

export function cancelFakeListen() {
  pending = null;
}

/** How long a scripted voice takes to say `text`: an override from the recorder, else an estimate. */
export function fakeSpeakMs(text: string): number {
  const override = w().__arziSpeakMs?.[text];
  if (override) return override;
  return Math.min(6500, Math.max(1600, text.length * 55));
}

if (typeof window !== "undefined" && fakeMicEnabled()) {
  w().__arziHear = async (text: string, durationMs?: number) => {
    const p = pending;
    if (!p) return false;
    pending = null;
    logEvent("hear", text);
    // Captions appear at speaking speed: spread over the voice clip's length when given.
    const span = durationMs ? Math.max(400, durationMs - 300) : 1400;
    const perChar = durationMs ? span / Math.max(1, text.length) : Math.min(34, span / Math.max(1, text.length));
    for (let i = 1; i <= text.length; i++) {
      p.onInterim(text.slice(0, i));
      await new Promise((r) => setTimeout(r, perChar));
    }
    await new Promise((r) => setTimeout(r, 300));
    p.onInterim("");
    p.resolve(text);
    return true;
  };
}
