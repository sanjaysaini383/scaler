import { Lightbulb, FilePlus2, ShieldQuestion } from "lucide-react";
import type { Nudge } from "@/engine/nudges";
import type { LanguageCode } from "@/lib/languages";
import { cn } from "@/lib/cn";

interface NudgeListProps {
  nudges: Nudge[];
  language: LanguageCode;
  onFix?: (fieldId: string) => void;
  compact?: boolean;
  className?: string;
}

const meta = {
  document: { icon: FilePlus2, tone: "bg-indigo-100/70 text-indigo-900", label: "Extra document" },
  note: { icon: Lightbulb, tone: "bg-saffron-100/70 text-saffron-700", label: "Good to know" },
  check: { icon: ShieldQuestion, tone: "bg-rose-100/70 text-rose-600", label: "Please double-check" },
};

/** Civic guidance that appeared because of what the applicant said. */
export function NudgeList({ nudges, language, onFix, compact, className }: NudgeListProps) {
  if (!nudges.length) return null;
  return (
    <section className={cn("rounded-xl3 bg-paper-200/60 p-4", className)} aria-label="Arzi noticed">
      {!compact && (
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-ink-500">
          Arzi noticed · {nudges.length}
        </p>
      )}
      <ul className={cn("space-y-2", !compact && "mt-3")}>
        {nudges.map((n) => {
          const m = meta[n.kind];
          const text = n.text[language] ?? n.text.en;
          return (
            <li key={n.id} className={cn("flex items-start gap-3 rounded-xl2 p-3", m.tone)}>
              <m.icon className="mt-0.5 size-4 shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{m.label}</p>
                <p lang={n.text[language] ? language : "en"} className={cn("mt-0.5 text-sm leading-relaxed", n.text[language] && language !== "en" && "font-indic")}>
                  {text}
                </p>
                {n.text[language] && language !== "en" && <p className="mt-1 text-xs opacity-70">{n.text.en}</p>}
              </div>
              {n.kind === "check" && n.fieldId && onFix && (
                <button type="button" onClick={() => onFix(n.fieldId!)} className="shrink-0 rounded-full bg-paper-50 px-3 py-1 text-xs font-semibold text-ink-900 hover:bg-white">
                  Fix
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
