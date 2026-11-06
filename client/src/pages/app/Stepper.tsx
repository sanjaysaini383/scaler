import { Check } from "lucide-react";
import { STEPS, stepIndex, type Step } from "@/store/session";
import { cn } from "@/lib/cn";

interface StepperProps {
  current: Step;
  onJump?: (step: Step) => void;
  /** Steps the user may jump back to. */
  reachable?: Set<Step>;
}

export function Stepper({ current, onJump, reachable }: StepperProps) {
  const idx = stepIndex(current);
  return (
    <ol className="flex items-center gap-2 sm:gap-3" aria-label="Progress">
      {STEPS.map((s, i) => {
        const done = i < idx;
        const active = i === idx;
        const canJump = !!onJump && !!reachable?.has(s.id) && !active;
        return (
          <li key={s.id} className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={!canJump}
              onClick={() => canJump && onJump?.(s.id)}
              aria-current={active ? "step" : undefined}
              className={cn(
                "group flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium transition",
                active && "bg-indigo-900 text-paper-50 shadow-soft",
                done && "text-ink-700",
                !active && !done && "text-ink-300",
                canJump && "hover:bg-paper-200",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full text-xs font-semibold",
                  active && "bg-paper-50 text-indigo-900",
                  done && "bg-leaf-100 text-leaf-700",
                  !active && !done && "bg-paper-200 text-ink-300",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span className={cn("hidden sm:inline", active && "inline")}>{s.label}</span>
            </button>
            {i < STEPS.length - 1 && (
              <span aria-hidden className={cn("h-px w-4 sm:w-8", i < idx ? "bg-leaf-500" : "bg-paper-300")} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
