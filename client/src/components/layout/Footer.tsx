import { Container } from "@/components/ui/Container";
import { LogoMark } from "@/components/ui/Logo";

export function Footer() {
  return (
    <footer className="border-t border-paper-300/70 bg-paper-200/50">
      <Container className="flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <LogoMark className="size-8" />
          <div>
            <p className="font-display text-lg font-semibold leading-tight">Arzi</p>
            <p className="text-sm text-ink-500">Speak, and your form fills itself.</p>
          </div>
        </div>
        <p className="max-w-md text-sm text-ink-500 text-pretty">
          Built for the Scaler × Wispr Flow <span className="font-medium text-ink-700">India Runs on Voice</span> hackathon.
          Voice-first by design: the conversation is the interface, the written form is the result.
        </p>
      </Container>
    </footer>
  );
}
