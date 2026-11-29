import { useEffect, useRef } from "react";
import type { AnswerMap, FormField, FormSchema } from "@/forms/types";
import type { LanguageCode } from "@/lib/languages";
import { cn } from "@/lib/cn";

interface FormPreviewProps {
  form: FormSchema;
  answers: AnswerMap;
  currentFieldId?: string;
  /** Fields recently captured, keyed by id with a timestamp. */
  flash: Record<string, number>;
  language: LanguageCode;
  onPick?: (field: FormField) => void;
  className?: string;
}

const FLASH_MS = 1800;

function isFlashing(flash: Record<string, number>, id: string): boolean {
  const t = flash[id];
  return !!t && Date.now() - t < FLASH_MS;
}

/**
 * The form as it is being filled. For an uploaded form with bounding boxes
 * the answers snap into the real boxes on the photo; for sample forms a
 * paper-like layout stands in. The current field pulses; captures flash.
 */
export function FormPreview({ form, answers, currentFieldId, flash, language, onPick, className }: FormPreviewProps) {
  const refs = useRef(new Map<string, HTMLElement>());
  const scroller = useRef<HTMLDivElement>(null);
  const hasOverlay = !!form.image && form.image.mediaType !== "application/pdf" && form.fields.some((f) => f.bbox);

  useEffect(() => {
    if (!currentFieldId) return;
    const el = refs.current.get(currentFieldId);
    const box = scroller.current;
    if (!el || !box) return;
    // Scroll only this panel, never the page, so the question stays in view.
    const c = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < c.top || r.bottom > c.bottom) box.scrollBy({ top: r.top - c.top - c.height / 3, behavior: "smooth" });
  }, [currentFieldId]);

  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) refs.current.set(id, el);
    else refs.current.delete(id);
  };

  const valueOf = (f: FormField) => {
    const a = answers[f.id];
    if (!a) return null;
    if (a.source === "skipped") return "";
    return a.value;
  };

  const filled = form.fields.filter((f) => answers[f.id] && answers[f.id].source !== "skipped").length;

  if (hasOverlay) {
    return (
      <div ref={scroller} className={cn("overflow-auto rounded-xl2 bg-ink-900/90 p-2", className)}>
        <div className="relative mx-auto w-full">
          <img src={form.image!.dataUrl} alt={form.title} className="block w-full rounded-lg" />
          {form.fields
            .filter((f) => f.bbox)
            .map((f) => {
              const v = valueOf(f);
              const current = f.id === currentFieldId;
              const b = f.bbox!;
              return (
                <button
                  type="button"
                  key={f.id}
                  ref={register(f.id)}
                  onClick={() => onPick?.(f)}
                  title={f.label}
                  style={{ left: b.x * 100 + "%", top: b.y * 100 + "%", width: b.w * 100 + "%", height: b.h * 100 + "%" }}
                  className={cn(
                    "absolute flex items-center overflow-hidden rounded-sm px-1 text-left font-mono text-[11px] font-semibold leading-none text-indigo-900 transition",
                    v ? "bg-paper-50/80" : "bg-saffron-100/30",
                    current && "animate-ring",
                    isFlashing(flash, f.id) && "animate-capture",
                  )}
                >
                  <span className="truncate">{v}</span>
                </button>
              );
            })}
        </div>
        <p className="px-2 pt-2 text-xs text-paper-300">
          {filled} of {form.fields.length} boxes filled
        </p>
      </div>
    );
  }

  return (
    <div ref={scroller} className={cn("overflow-auto rounded-xl2 bg-paper-50 p-4 shadow-soft hairline", className)}>
      <div className="border-b border-ink-900/60 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-500">{form.issuer ?? "Application form"}</p>
        <p className="mt-1 font-display text-lg font-semibold leading-tight">{form.title}</p>
        {form.titleLocal?.[language] && language !== "en" && (
          <p lang={language} className="font-indic text-sm text-ink-700">
            {form.titleLocal[language]}
          </p>
        )}
      </div>

      <ol className="mt-3 space-y-2.5">
        {form.fields.map((f, i) => {
          const v = valueOf(f);
          const current = f.id === currentFieldId;
          const skipped = v === "";
          return (
            <li key={f.id} ref={register(f.id)}>
              <button
                type="button"
                onClick={() => onPick?.(f)}
                className={cn(
                  "flex w-full items-stretch gap-2 rounded-lg p-1 text-left transition",
                  isFlashing(flash, f.id) && "animate-capture",
                )}
              >
                <span className="w-6 shrink-0 pt-1.5 text-[10px] font-semibold text-ink-300">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-500">{f.label}</span>
                  <span
                    className={cn(
                      "mt-0.5 block min-h-7 rounded-md border px-2 py-1 font-mono text-[13px] font-semibold tracking-wide",
                      v ? "border-paper-400 bg-white text-indigo-900" : "border-dashed border-paper-400 bg-paper-100 text-ink-300",
                      skipped && "italic font-normal",
                      current && "animate-ring border-saffron-500",
                    )}
                  >
                    {v === null ? (current ? "listening…" : " ") : skipped ? "skipped" : v}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center justify-between border-t border-paper-300 pt-3 text-xs text-ink-500">
        <span>
          {filled} of {form.fields.length} filled
        </span>
        <span className="font-indic">अर्ज़ी</span>
      </div>
    </div>
  );
}
