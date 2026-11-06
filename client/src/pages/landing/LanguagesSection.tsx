import { Languages } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { LANGUAGES } from "@/lib/languages";

export function LanguagesSection() {
  const row = [...LANGUAGES, ...LANGUAGES];
  return (
    <section id="languages" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <Badge tone="leaf">
              <Languages className="size-3.5" aria-hidden /> Languages
            </Badge>
            <h2 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">
              Speak the way you actually speak.
            </h2>
            <p className="mt-4 text-pretty text-lg text-ink-700">
              Switch between your mother tongue and English mid-sentence. Arzi detects the language,
              understands numbers said in words, and writes the answer in the script the form needs.
            </p>
          </div>
          <p className="text-sm text-ink-500">Eight languages today. More as speech models improve.</p>
        </div>
      </Container>

      <div className="relative mt-12 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <ul className="flex w-max animate-marquee gap-4 hover:[animation-play-state:paused]">
          {row.map((l, i) => (
            <li
              key={l.code + i}
              className="flex min-w-[260px] flex-col gap-1 rounded-xl3 bg-paper-50 px-6 py-5 hairline shadow-soft"
              lang={l.code}
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-500">{l.name}</span>
              <span className="font-display text-3xl font-semibold">{l.native}</span>
              <span className="mt-1 text-sm text-ink-700">{l.sample}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
