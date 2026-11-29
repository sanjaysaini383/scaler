import { ArrowLeft, ArrowRight, Mic, Loader2, AlertTriangle, Sparkles, Cpu } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FieldTypeIcon } from "@/components/ui/FieldTypeIcon";
import { localized } from "@/forms/types";
import { useSession } from "@/store/session";
import { getLanguage } from "@/lib/languages";
import { useFormPreparation } from "@/engine/useFormPreparation";

export function FieldsStep() {
  const { form, language, engine, engineLabel, extracting, extractNote, error, setStep, setForm } = useSession();
  useFormPreparation();
  if (!form) return null;
  const lang = getLanguage(language);
  const hasLocalised = form.fields.length > 0 && form.fields.every((f) => !!f.question[language]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge tone={form.source === "sample" ? "leaf" : "indigo"}>{form.source === "sample" ? "Sample form" : "Your form"}</Badge>
          <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">{form.title}</h2>
          {form.issuer && <p className="mt-1 text-ink-500">{form.issuer}</p>}
        </div>
        <div className="flex items-center gap-2 text-sm text-ink-500">
          {engine === "ai" ? (
            <Badge tone="saffron">
              <Sparkles className="size-3.5" aria-hidden /> {engineLabel ?? "AI"} + offline rules
            </Badge>
          ) : (
            <Badge tone="paper">
              <Cpu className="size-3.5" aria-hidden /> On-device · no key needed
            </Badge>
          )}
        </div>
      </div>

      {extracting && (
        <div className="mt-8 flex items-center gap-4 rounded-xl3 bg-indigo-100/60 p-6 text-indigo-900">
          <Loader2 className="size-6 shrink-0 animate-spin" aria-hidden />
          <div>
            <p className="font-semibold">{extractNote ?? "Reading your form"}…</p>
            <p className="text-sm opacity-80">
              {engine === "ai"
                ? "Arzi is finding every field and working out what each one really asks for."
                : "Reading the printed labels on this device. Nothing is uploaded. The first time can take half a minute while language data downloads."}
            </p>
          </div>
        </div>
      )}

      {error && !extracting && (
        <div className="mt-8 flex items-start gap-4 rounded-xl3 bg-rose-100 p-6 text-rose-600">
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Arzi could not read this form</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {!extracting && form.fields.length > 0 && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-500">
            <span>
              <strong className="text-ink-900">{form.fields.length}</strong> fields found
            </span>
            <span>
              <strong className="text-ink-900">{form.documents.length}</strong> documents to attach
            </span>
            <span>
              Questions in <strong className="text-ink-900">{lang.name}</strong>
              {!hasLocalised && <span className="ml-1 text-saffron-700">(some will be asked in English)</span>}
            </span>
          </div>

          <ol className="mt-6 grid gap-3 md:grid-cols-2">
            {form.fields.map((f, i) => (
              <li key={f.id} className="flex items-start gap-3 rounded-xl2 bg-paper-50 p-4 hairline">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-paper-200 text-ink-700">
                  <FieldTypeIcon type={f.type} className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                    {i + 1}. {f.label}
                    {!f.required && <span className="ml-1 normal-case tracking-normal text-ink-300">optional</span>}
                  </p>
                  <p lang={f.question[language] ? language : "en"} className="mt-1 text-[15px] leading-relaxed text-ink-900">
                    {localized(f.question, language)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          leading={<ArrowLeft className="size-4" aria-hidden />}
          onClick={() => {
            setForm(null);
            setStep("intake");
          }}
        >
          Change form
        </Button>
        <Button
          size="lg"
          disabled={extracting || form.fields.length === 0}
          leading={<Mic className="size-5" aria-hidden />}
          trailing={<ArrowRight className="size-5" aria-hidden />}
          onClick={() => setStep("talk")}
        >
          Start talking in {lang.native}
        </Button>
      </div>
    </div>
  );
}
