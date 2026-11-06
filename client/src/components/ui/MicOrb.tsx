import { motion } from "framer-motion";
import { Loader2, Mic, MicOff, Volume2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { Waveform } from "./Waveform";

export type OrbState = "idle" | "speaking" | "listening" | "thinking" | "paused" | "finished";

interface MicOrbProps {
  state: OrbState;
  onClick?: () => void;
  label?: string;
  disabled?: boolean;
}

const palette: Record<OrbState, string> = {
  idle: "bg-saffron-500 text-white",
  paused: "bg-saffron-500 text-white",
  speaking: "bg-indigo-900 text-paper-50",
  listening: "bg-saffron-500 text-white",
  thinking: "bg-ink-900 text-paper-50",
  finished: "bg-leaf-600 text-white",
};

/** The big round microphone that shows whether Arzi is speaking, listening or thinking. */
export function MicOrb({ state, onClick, label, disabled }: MicOrbProps) {
  const listening = state === "listening";
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative grid place-items-center">
        {listening && (
          <>
            <span className="absolute size-28 rounded-full bg-saffron-400/40 animate-pulse-ring" aria-hidden />
            <span className="absolute size-28 rounded-full bg-saffron-400/30 animate-pulse-ring [animation-delay:600ms]" aria-hidden />
          </>
        )}
        {state === "speaking" && (
          <span className="absolute size-32 rounded-full bg-indigo-500/15 animate-float" aria-hidden />
        )}
        <motion.button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label ?? "Microphone"}
          aria-pressed={listening}
          whileTap={{ scale: 0.94 }}
          animate={{ scale: listening ? [1, 1.05, 1] : 1 }}
          transition={listening ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          className={cn(
            "relative z-10 grid size-28 place-items-center rounded-full shadow-lift transition-colors",
            palette[state],
            listening && "shadow-glow",
            disabled && "opacity-60",
          )}
        >
          {state === "speaking" && <Volume2 className="size-11" aria-hidden />}
          {state === "listening" && <Waveform active bars={7} tone="paper" className="h-10" />}
          {state === "thinking" && <Loader2 className="size-11 animate-spin" aria-hidden />}
          {(state === "idle" || state === "paused") && <Mic className="size-11" aria-hidden />}
          {state === "finished" && <MicOff className="size-11" aria-hidden />}
        </motion.button>
      </div>
      {label && (
        <p className="text-sm font-medium text-ink-500" aria-live="polite">
          {label}
        </p>
      )}
    </div>
  );
}
