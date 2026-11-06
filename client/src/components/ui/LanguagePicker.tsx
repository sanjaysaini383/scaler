import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import { cn } from "@/lib/cn";

interface LanguagePickerProps {
  value: LanguageCode;
  onChange: (code: LanguageCode) => void;
  compact?: boolean;
  className?: string;
}

export function LanguagePicker({ value, onChange, compact, className }: LanguagePickerProps) {
  return (
    <div role="radiogroup" aria-label="Language" className={cn("flex flex-wrap gap-2", className)}>
      {LANGUAGES.map((l) => {
        const active = l.code === value;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l.code}
            onClick={() => onChange(l.code)}
            className={cn(
              "rounded-full border px-3.5 py-2 text-sm font-medium transition-all",
              active
                ? "border-indigo-900 bg-indigo-900 text-paper-50 shadow-soft"
                : "border-paper-300 bg-paper-50 text-ink-700 hover:border-ink-300 hover:bg-white",
              compact && "px-3 py-1.5 text-xs",
            )}
          >
            <span className="font-semibold">{l.native}</span>
            {!compact && l.native !== l.name && <span className={cn("ml-1.5", active ? "text-paper-300" : "text-ink-500")}>{l.name}</span>}
          </button>
        );
      })}
    </div>
  );
}
