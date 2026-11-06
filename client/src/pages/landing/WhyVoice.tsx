import { motion } from "framer-motion";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";

const facts = [
  {
    stat: "1 in 10",
    label: "Indians speak English",
    body: "Yet almost every bank, pension, scholarship and ration form is printed in English or formal Hindi.",
    source: "Census of India, 2011",
  },
  {
    stat: "₹20–200",
    label: "paid per form to a tout",
    body: "Cyber-café and counter operators fill forms for people who can speak fluently but read hesitantly.",
    source: "Typical CSC / cyber-café rates",
  },
  {
    stat: "1 mistake",
    label: "is a rejected application",
    body: "A wrong date format or a missing PIN code means another queue, another day of lost wages.",
    source: "Everyday experience at any counter",
  },
];

export function WhyVoice() {
  return (
    <section id="why" className="scroll-mt-20 bg-indigo-900 py-20 text-paper-50 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div>
          <Badge tone="saffron">Why voice</Badge>
          <h2 className="mt-4 text-balance text-4xl font-semibold sm:text-5xl">
            The form, not the eligibility, is what keeps people out.
          </h2>
          <p className="mt-5 text-pretty text-lg leading-relaxed text-paper-300">
            The next billion users will not type. They will talk. Arzi meets people where they already are:
            fluent speakers, hesitant readers, and the family member who does everyone&apos;s paperwork.
          </p>
          <blockquote className="mt-8 border-l-2 border-saffron-500 pl-5 text-paper-200">
            <p lang="hi" className="font-indic text-xl leading-relaxed">
              “फ़ॉर्म अंग्रेज़ी में है, मैं हिंदी में बोलूँगा। बाकी अर्ज़ी संभाल लेगी।”
            </p>
            <footer className="mt-2 text-sm text-paper-300/80">The promise, in one sentence.</footer>
          </blockquote>
        </div>

        <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {facts.map((f, i) => (
            <motion.li
              key={f.stat}
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-xl3 bg-indigo-700/50 p-6 ring-1 ring-paper-50/10 lg:flex lg:items-baseline lg:gap-8"
            >
              <p className="font-display text-4xl font-semibold text-saffron-400 lg:w-40 lg:shrink-0">{f.stat}</p>
              <div>
                <p className="mt-1 text-lg font-medium text-paper-50 lg:mt-0">{f.label}</p>
                <p className="mt-1.5 text-pretty text-paper-300">{f.body}</p>
                <p className="mt-2 text-xs uppercase tracking-wider text-paper-300/60">{f.source}</p>
              </div>
            </motion.li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
