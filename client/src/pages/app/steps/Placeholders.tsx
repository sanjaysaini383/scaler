import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSession, type Step } from "@/store/session";

function Stub({ title, body, back, next }: { title: string; body: string; back: Step; next?: Step }) {
  const setStep = useSession((s) => s.setStep);
  return (
    <div className="rounded-xl3 bg-paper-50 p-8 text-center hairline">
      <h2 className="text-3xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-ink-700">{body}</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button variant="ghost" leading={<ArrowLeft className="size-4" aria-hidden />} onClick={() => setStep(back)}>
          Back
        </Button>
        {next && (
          <Button trailing={<ArrowRight className="size-4" aria-hidden />} onClick={() => setStep(next)}>
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}

export function TalkStep() {
  return <Stub title="Talk" body="The voice conversation lands here next." back="fields" next="review" />;
}

export function ReviewStep() {
  return <Stub title="Review" body="Read back and correct answers by voice." back="talk" next="export" />;
}

export function ExportStep() {
  return <Stub title="Print" body="Download the filled form and the document checklist." back="review" />;
}
