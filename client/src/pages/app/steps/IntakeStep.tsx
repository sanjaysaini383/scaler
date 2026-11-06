import { useCallback, useRef, useState, type DragEvent } from "react";
import { Camera, FileUp, Landmark, Wheat, GraduationCap, ArrowRight, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { LanguagePicker } from "@/components/ui/LanguagePicker";
import { SAMPLE_FORMS } from "@/forms/samples";
import { demoAnswersFor } from "@/forms/samples/demo";
import type { FormSchema } from "@/forms/types";
import { fileToFormImage, isSupportedFormFile } from "@/lib/image";
import { useSession } from "@/store/session";
import { cn } from "@/lib/cn";

const icons = { bank: Landmark, welfare: Wheat, education: GraduationCap } as const;

function SampleCard({ form, onPick }: { form: FormSchema; onPick: (f: FormSchema) => void }) {
  const Icon = icons[form.category as keyof typeof icons] ?? Landmark;
  return (
    <button
      type="button"
      onClick={() => onPick(form)}
      className="group flex w-full items-start gap-4 rounded-xl2 bg-paper-50 p-4 text-left hairline transition hover:-translate-y-0.5 hover:bg-white hover:shadow-lift"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-saffron-100 text-saffron-700">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug">{form.title}</span>
        {form.titleLocal?.hi && (
          <span lang="hi" className="mt-0.5 block text-sm text-ink-500">
            {form.titleLocal.hi}
          </span>
        )}
        <span className="mt-2 block text-xs text-ink-500">
          {form.fields.length} fields · {form.documents.length} documents to attach
        </span>
      </span>
      <ArrowRight className="mt-1 size-5 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-saffron-600" aria-hidden />
    </button>
  );
}

export function IntakeStep() {
  const { language, setLanguage, setForm, setStep, setExtracting, setError, setAnswer } = useSession();
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const pickSample = (form: FormSchema) => {
    setForm(form);
    setStep("fields");
  };

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setLocalError(null);
      if (!isSupportedFormFile(file)) {
        setLocalError("Please choose a JPG, PNG, WEBP photo or a PDF of the form.");
        return;
      }
      setBusy(true);
      try {
        const image = await fileToFormImage(file);
        setForm({
          id: "upload-" + Date.now(),
          title: file.name.replace(/\.[a-z0-9]+$/i, ""),
          category: "other",
          source: "upload",
          fields: [],
          documents: [],
          image,
        });
        setError(null);
        setExtracting(true);
        setStep("fields");
      } catch (e) {
        setLocalError(e instanceof Error ? e.message : "Could not read that file.");
      } finally {
        setBusy(false);
      }
    },
    [setForm, setStep, setExtracting, setError],
  );

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <h2 className="text-3xl font-semibold sm:text-4xl">Which form are we filling today?</h2>
        <p className="mt-2 text-ink-700">Show Arzi the form, then pick the language you want to talk in.</p>

        <div className="mt-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-500">I want to talk in</p>
          <LanguagePicker value={language} onChange={setLanguage} />
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "mt-8 rounded-xl3 border-2 border-dashed p-8 text-center transition",
            dragging ? "border-saffron-500 bg-saffron-100/50" : "border-paper-400 bg-paper-50/60",
          )}
        >
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-100 text-indigo-700">
            <ImageIcon className="size-6" aria-hidden />
          </span>
          <p className="mt-4 text-lg font-semibold">Drop a photo or PDF of the form here</p>
          <p className="mt-1 text-sm text-ink-500">A clear, straight photo in good light works best. Nothing is uploaded until Arzi reads it.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Button variant="secondary" loading={busy} leading={<FileUp className="size-4" aria-hidden />} onClick={() => fileRef.current?.click()}>
              Choose a file
            </Button>
            <Button variant="indigo" loading={busy} leading={<Camera className="size-4" aria-hidden />} onClick={() => cameraRef.current?.click()}>
              Take a photo
            </Button>
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => void handleFile(e.target.files?.[0])} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void handleFile(e.target.files?.[0])} />
          {localError && <p className="mt-4 text-sm font-medium text-rose-600">{localError}</p>}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="font-sans text-lg font-semibold">Or try a sample form</h3>
          <Badge tone="leaf">Works offline</Badge>
        </div>
        <p className="mt-1 text-sm text-ink-500">Three everyday forms, with questions ready in Hindi and English.</p>
        <ul className="mt-4 space-y-3">
          {SAMPLE_FORMS.map((f) => (
            <li key={f.id}>
              <SampleCard form={f} onPick={pickSample} />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-500">
          No microphone handy?{" "}
          <button
            type="button"
            onClick={() => {
              const form = SAMPLE_FORMS[0];
              setForm(form);
              for (const a of Object.values(demoAnswersFor(form))) setAnswer(a);
              setStep("review");
            }}
            className="font-medium text-indigo-700 underline-offset-2 hover:underline"
          >
            See a completed example
          </button>{" "}
          to jump straight to review and print.
        </p>
      </div>
    </div>
  );
}
