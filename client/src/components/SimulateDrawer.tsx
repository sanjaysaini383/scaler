import { AnimatePresence, motion } from "framer-motion";
import { AudioLines, X } from "lucide-react";
import type { Simulation } from "@/engine/simulate";
import { cn } from "@/lib/cn";

interface SimulateDrawerProps {
  open: boolean;
  onClose: () => void;
  simulations: Simulation[];
  onPick: (s: Simulation) => void;
  busy?: boolean;
}

const kindTone: Record<Simulation["kind"], string> = {
  clean: "bg-leaf-100 text-leaf-700",
  messy: "bg-saffron-100 text-saffron-700",
  multi: "bg-indigo-100 text-indigo-700",
  tricky: "bg-rose-100 text-rose-600",
  command: "bg-paper-200 text-ink-700",
};

/**
 * "Simulate voice": realistic transcripts that run through the exact same
 * pipeline as live speech, for judges without a microphone or an API key.
 */
export function SimulateDrawer({ open, onClose, simulations, onPick, busy }: SimulateDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2 }}
          className="mx-auto mt-4 w-full max-w-2xl rounded-xl3 bg-indigo-900 p-4 text-paper-50 shadow-lift"
          role="dialog"
          aria-label="Simulate spoken input"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 font-semibold">
                <AudioLines className="size-4 text-saffron-400" aria-hidden /> Simulate spoken input
              </p>
              <p className="mt-0.5 text-sm text-paper-300">
                No microphone? Pick what a real applicant might say. It runs through the same speech pipeline, waveform, checks and read-back.
              </p>
            </div>
            <button type="button" onClick={onClose} className="rounded-full p-1.5 text-paper-300 hover:bg-indigo-700 hover:text-paper-50" aria-label="Close">
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {simulations.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPick(s)}
                  className="flex w-full flex-col items-start gap-1 rounded-xl2 bg-indigo-700/60 p-3 text-left transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", kindTone[s.kind])}>{s.label}</span>
                  <span className="text-sm leading-snug text-paper-50">“{s.text}”</span>
                </button>
              </li>
            ))}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
