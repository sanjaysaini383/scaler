import { isRecognitionSupported } from "./useSpeechRecognition";
import { isSynthesisSupported } from "./useSpeechSynthesis";
import { fakeMicEnabled } from "./fakeMic";

export interface VoiceSupport {
  recognition: boolean;
  synthesis: boolean;
  secureContext: boolean;
  /** Human-readable reason voice will not work, or null when it should. */
  blocker: string | null;
}

export function getVoiceSupport(): VoiceSupport {
  const recognition = isRecognitionSupported();
  const synthesis = fakeMicEnabled() || isSynthesisSupported();
  const secureContext = typeof window === "undefined" ? true : window.isSecureContext;
  let blocker: string | null = null;
  if (!secureContext) blocker = "The microphone only works on https or localhost.";
  else if (!recognition) blocker = "This browser cannot listen. Use Chrome or Edge on desktop, or Chrome on Android.";
  else if (!synthesis) blocker = "This browser cannot speak. Questions will be shown as text instead.";
  return { recognition, synthesis, secureContext, blocker };
}
