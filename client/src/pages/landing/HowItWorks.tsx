import { motion } from "framer-motion";
import { Camera, MessagesSquare, FileCheck2 } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";

const steps = [
  {
    icon: Camera,
    n: "01",
    title: "Show Arzi the form",
    body: "Photograph the paper form or upload the PDF. Arzi reads every field and works out what each one is really asking for.",
    accent: "bg-indigo-100 text-indigo-700",
  },
  {
    icon: MessagesSquare,
    n: "02",
    title: "Talk it through",
    body: "One plain question at a time, spoken in your language. Answer out loud. Say \"peeche\" to go back, \"chhodo\" to skip, \"dobara\" to hear it again.",
    accent: "bg-saffron-100 text-saffron-700",
  },
  {
    icon: FileCheck2,
    n: "03",
    title: "Hear it back, print it",
    body: "Arzi reads the finished form back to you, produces a print-ready PDF, and tells you which documents to attach.",
    accent: "bg-leaf-100 text-leaf-700",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="max-w-2xl">
          <Badge tone="indigo">How it works</Badge>
          <h2 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">
            The conversation is the interface. The form is the result.
          </h2>
          <p className="mt-4 text-pretty text-lg text-ink-700">
            Nothing to read, nothing to type. Arzi inverts the usual app: text is only the output.
          </p>
        </div>

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <motion.li
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.55, delay: i * 0.12, ease: [0.2, 0.7, 0.2, 1] }}
              className="group relative rounded-xl3 bg-paper-50 p-7 hairline shadow-soft transition hover:-translate-y-1 hover:shadow-lift"
            >
              <span className="font-display text-6xl font-semibold text-paper-300 transition group-hover:text-saffron-200">
                {s.n}
              </span>
              <span className={"absolute right-6 top-6 grid size-11 place-items-center rounded-2xl " + s.accent}>
                <s.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 text-2xl font-semibold">{s.title}</h3>
              <p className="mt-3 text-pretty leading-relaxed text-ink-700">{s.body}</p>
            </motion.li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
