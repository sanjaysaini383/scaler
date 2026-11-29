import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, FileJson, Printer, RotateCcw, CheckSquare, Square, Loader2, AlertTriangle, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { localized } from "@/forms/types";
import { getLanguage } from "@/lib/languages";
import { useSession } from "@/store/session";
import { buildFilledPdf } from "@/export/pdf";
import { buildSessionJson } from "@/export/json";
import { downloadBytes, slugify } from "@/export/download";
import { computeNudges } from "@/engine/nudges";
import { NudgeList } from "@/components/NudgeList";
import { cn } from "@/lib/cn";

export function ExportStep() {
  const { form, answers, language, setStep, reset } = useSession();
  const [pdf, setPdf] = useState<{ bytes: Uint8Array; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const filename = useMemo(() => slugify(form?.title ?? "form") + "-arzi", [form?.title]);

  useEffect(() => {
    if (!form) return;
    let url: string | null = null;
    let cancelled = false;
    setPdf(null);
    setError(null);
    buildFilledPdf(form, answers, language)
      .then((bytes) => {
        if (cancelled) return;
        url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        setPdf({ bytes, url });
      })
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Could not build the PDF."));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [form, answers, language]);

  if (!form) return null;
  const lang = getLanguage(language);
  const answered = form.fields.filter((f) => answers[f.id] && answers[f.id].source !== "skipped").length;
  const hasOverlay = !!form.image && form.fields.some((f) => f.bbox);
  const nudges = computeNudges(form, answers);
  const extraDocs = nudges.filter((n) => n.kind === "document");
  const notes = nudges.filter((n) => n.kind !== "document");

  const print = () => {
    if (!pdf) return;
    const w = window.open(pdf.url, "_blank");
    w?.addEventListener("load", () => w.print());
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <Badge tone="leaf">
          <PartyPopper className="size-3.5" aria-hidden /> Arzi taiyaar
        </Badge>
        <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">Your form is ready to print</h2>
        <p className="mt-2 text-ink-700">
          {answered} of {form.fields.length} fields filled by talking in {lang.name}.
          {hasOverlay ? " Answers are written onto your original form, with a typed copy behind it." : " A clean typed copy of the application, with the document checklist and declaration."}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" leading={<Download className="size-5" aria-hidden />} disabled={!pdf} onClick={() => pdf && downloadBytes(pdf.bytes, filename + ".pdf", "application/pdf")}>
            Download PDF
          </Button>
          <Button size="lg" variant="indigo" leading={<Printer className="size-5" aria-hidden />} disabled={!pdf} onClick={print}>
            Print
          </Button>
          <Button size="lg" variant="secondary" leading={<FileJson className="size-5" aria-hidden />} onClick={() => downloadBytes(buildSessionJson(form, answers, language), filename + ".json", "application/json")}>
            Data (JSON)
          </Button>
        </div>

        <section className="mt-10">
          <h3 className="font-sans text-lg font-semibold">Before you go to the counter</h3>
          <p className="mt-1 text-sm text-ink-500">Tick each document as you put it in the folder.</p>
          <ul className="mt-4 space-y-2">
            {form.documents.map((d) => {
              const on = !!checked[d.id];
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => setChecked((c) => ({ ...c, [d.id]: !on }))}
                    aria-pressed={on}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl2 p-3.5 text-left transition hairline",
                      on ? "bg-leaf-100/70" : "bg-paper-50 hover:bg-white",
                    )}
                  >
                    {on ? <CheckSquare className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden /> : <Square className="mt-0.5 size-5 shrink-0 text-ink-300" aria-hidden />}
                    <span className="min-w-0">
                      <span className={cn("block font-medium", on && "line-through text-ink-500")}>{localized(d.label, "en")}</span>
                      {d.label[language] && language !== "en" && (
                        <span lang={language} className="block font-indic text-sm text-ink-500">
                          {d.label[language]}
                        </span>
                      )}
                      {d.optional && <span className="mt-0.5 block text-xs uppercase tracking-wider text-ink-300">if available</span>}
                    </span>
                  </button>
                </li>
              );
            })}
            {extraDocs.map((n) => {
              const on = !!checked[n.id];
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => setChecked((c) => ({ ...c, [n.id]: !on }))}
                    aria-pressed={on}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl2 p-3.5 text-left transition hairline",
                      on ? "bg-leaf-100/70" : "bg-indigo-100/50 hover:bg-indigo-100",
                    )}
                  >
                    {on ? <CheckSquare className="mt-0.5 size-5 shrink-0 text-leaf-700" aria-hidden /> : <Square className="mt-0.5 size-5 shrink-0 text-indigo-700" aria-hidden />}
                    <span className="min-w-0">
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-indigo-700">Added by Arzi from your answers</span>
                      <span className={cn("block font-medium", on && "line-through text-ink-500")}>{n.text.en}</span>
                      {n.text[language] && language !== "en" && (
                        <span lang={language} className="block font-indic text-sm text-ink-500">
                          {n.text[language]}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <NudgeList nudges={notes} language={language} className="mt-4" />
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" leading={<ArrowLeft className="size-4" aria-hidden />} onClick={() => setStep("review")}>
            Back to review
          </Button>
          <Button variant="secondary" leading={<RotateCcw className="size-4" aria-hidden />} onClick={reset}>
            Fill another form
          </Button>
        </div>
      </div>

      <div className="min-h-[32rem] overflow-hidden rounded-xl3 bg-ink-900/90 p-2 shadow-lift">
        {pdf ? (
          <iframe title="Filled form preview" src={pdf.url + "#toolbar=0&view=FitH"} className="h-full min-h-[32rem] w-full rounded-xl2 bg-white" />
        ) : error ? (
          <div className="flex h-full min-h-[32rem] flex-col items-center justify-center gap-3 text-paper-50">
            <AlertTriangle className="size-8 text-rose-600" aria-hidden />
            <p className="max-w-sm text-center text-sm">{error}</p>
          </div>
        ) : (
          <div className="flex h-full min-h-[32rem] flex-col items-center justify-center gap-3 text-paper-300">
            <Loader2 className="size-8 animate-spin" aria-hidden />
            <p className="text-sm">Laying out your form…</p>
          </div>
        )}
      </div>
    </div>
  );
}
