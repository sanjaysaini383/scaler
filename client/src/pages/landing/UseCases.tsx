import { Link } from "react-router-dom";
import { ArrowRight, Landmark, Wheat, GraduationCap, HeartPulse, Stethoscope, Briefcase } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const cases = [
  { icon: Landmark, title: "Bank account opening", who: "First-generation customers, Jan Dhan accounts", tone: "text-indigo-700 bg-indigo-100" },
  { icon: Wheat, title: "Ration card & PM-Kisan", who: "Rural households, farmers, migrant families", tone: "text-leaf-700 bg-leaf-100" },
  { icon: GraduationCap, title: "Scholarship applications", who: "Students applying to state and central schemes", tone: "text-saffron-700 bg-saffron-100" },
  { icon: HeartPulse, title: "Pension & widow benefits", who: "Elderly applicants and their caregivers", tone: "text-rose-600 bg-rose-100" },
  { icon: Stethoscope, title: "Hospital admission", who: "Families at a government hospital counter", tone: "text-indigo-700 bg-indigo-100" },
  { icon: Briefcase, title: "Labour & e-Shram registration", who: "Gig and construction workers", tone: "text-leaf-700 bg-leaf-100" },
];

export function UseCases() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="max-w-2xl">
          <Badge tone="saffron">One tool, every form</Badge>
          <h2 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">
            Not an app per scheme. The paper on the counter, today.
          </h2>
          <p className="mt-4 text-pretty text-lg text-ink-700">
            Arzi needs no integration with any government backend to be useful on day one. If it is a form,
            Arzi can walk you through it.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((c) => (
            <li
              key={c.title}
              className="flex items-start gap-4 rounded-xl3 bg-paper-50 p-5 hairline shadow-soft transition hover:shadow-lift"
            >
              <span className={"grid size-11 shrink-0 place-items-center rounded-2xl " + c.tone}>
                <c.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-sans text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 text-sm text-ink-500">{c.who}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-16 overflow-hidden rounded-xl3 bg-saffron-500 text-white shadow-lift">
          <div className="grid items-center gap-8 p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-balance text-3xl font-semibold sm:text-4xl">Try it with a sample form. No account, no typing.</h2>
              <p className="mt-3 max-w-xl text-pretty text-white/85">
                Pick a bank, ration card or scholarship form, choose your language, and let Arzi ask the questions.
                Works in Chrome on desktop and Android.
              </p>
            </div>
            <div className="flex lg:justify-end">
              <Link to="/app">
                <Button size="lg" variant="indigo" trailing={<ArrowRight className="size-5" aria-hidden />}>
                  Open the workspace
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
