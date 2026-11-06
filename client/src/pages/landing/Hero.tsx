import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Check, Mic, Volume2, Sparkles, Ban } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Waveform } from "@/components/ui/Waveform";

const demo = [
  { q: "आपका पूरा नाम बताइए, जैसा आधार पर लिखा है।", a: "राम कुमार", field: "Full name", value: "RAM KUMAR" },
  { q: "आपका पिन कोड क्या है?", a: "दो दो एक एक शून्य एक", field: "PIN code", value: "221101" },
  { q: "आपकी जन्म तिथि बताइए।", a: "पंद्रह अगस्त उन्नीस सौ पचासी", field: "Date of birth", value: "15 / 08 / 1985" },
];

function ConversationCard() {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ask" | "listen" | "filled">("ask");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("listen"), 1400);
    const t2 = setTimeout(() => setPhase("filled"), 2900);
    const t3 = setTimeout(() => {
      setPhase("ask");
      setI((v) => (v + 1) % demo.length);
    }, 4600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [i]);

  const step = demo[i];

  return (
    <div className="relative mx-auto w-full max-w-md">
      <motion.div
        initial={{ opacity: 0, y: 24, rotate: -1.5 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
        className="rounded-xl3 bg-paper-50 p-5 shadow-lift hairline ruled-paper"
      >
        <div className="flex items-center justify-between">
          <Badge tone="indigo">Bank account form</Badge>
          <span className="text-xs font-medium text-ink-500">
            {i + 1} / {demo.length}
          </span>
        </div>

        <div className="mt-5 space-y-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={"q-" + i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
              className="flex items-start gap-3"
            >
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-indigo-900 text-paper-50">
                <Volume2 className="size-4" aria-hidden />
              </span>
              <p lang="hi" className="rounded-2xl rounded-tl-sm bg-indigo-100/70 px-4 py-2.5 text-[15px] leading-relaxed text-indigo-900">
                {step.q}
              </p>
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {phase !== "ask" && (
              <motion.div
                key={"a-" + i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="flex items-start justify-end gap-3"
              >
                <p lang="hi" className="rounded-2xl rounded-tr-sm bg-saffron-100 px-4 py-2.5 text-[15px] leading-relaxed text-saffron-700">
                  {step.a}
                </p>
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-saffron-500 text-white">
                  <Mic className="size-4" aria-hidden />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-between rounded-2xl bg-paper-200/70 px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">{step.field}</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={"v-" + i + "-" + phase}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-0.5 font-mono text-lg font-semibold tracking-wide text-ink-900"
              >
                {phase === "filled" ? step.value : "____________"}
              </motion.p>
            </AnimatePresence>
          </div>
          {phase === "filled" ? (
            <span className="grid size-9 place-items-center rounded-full bg-leaf-100 text-leaf-700">
              <Check className="size-5" aria-hidden />
            </span>
          ) : (
            <Waveform active={phase === "listen"} />
          )}
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-6 top-10 hidden items-center gap-1.5 rounded-full bg-paper-50 px-3.5 py-2 text-sm font-medium shadow-soft hairline sm:flex"
      >
        <Ban className="size-4 text-rose-600" aria-hidden /> No typing. At all.
      </motion.div>
      <motion.div
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
        className="absolute -right-4 bottom-10 hidden items-center gap-1.5 rounded-full bg-paper-50 px-3.5 py-2 text-sm font-medium shadow-soft hairline sm:flex"
      >
        <Sparkles className="size-4 text-saffron-500" aria-hidden /> Print-ready PDF
      </motion.div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-[520px] bg-[radial-gradient(60%_60%_at_30%_40%,rgb(224_122_31/0.18),transparent_70%),radial-gradient(50%_50%_at_80%_20%,rgb(49_46_129/0.14),transparent_70%)]"
      />
      <Container className="grid items-center gap-14 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:py-28">
        <div className="animate-fade-up">
          <Badge tone="saffron" className="mb-6">
            <Mic className="size-3.5" aria-hidden /> Voice-first · Built for Bharat
          </Badge>
          <h1 className="text-balance text-5xl font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">
            Bolo.
            <br />
            <span className="italic text-saffron-600">Arzi taiyaar.</span>
          </h1>
          <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-ink-700 sm:text-xl">
            Photograph any form. Answer a few questions out loud in your own language. Walk away with a
            print-ready application and a list of documents to attach.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/app">
              <Button
                size="lg"
                leading={<Mic className="size-5" aria-hidden />}
                trailing={<ArrowRight className="size-5" aria-hidden />}
              >
                Fill a form by voice
              </Button>
            </Link>
            <a href="#how">
              <Button size="lg" variant="secondary">
                See how it works
              </Button>
            </a>
          </div>
          <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-500">
            <div className="flex items-center gap-2">
              <Check className="size-4 text-leaf-600" aria-hidden /> Works with any paper form
            </div>
            <div className="flex items-center gap-2">
              <Check className="size-4 text-leaf-600" aria-hidden /> 8 Indian languages
            </div>
            <div className="flex items-center gap-2">
              <Check className="size-4 text-leaf-600" aria-hidden /> Data stays on your device
            </div>
          </dl>
        </div>
        <ConversationCard />
      </Container>
    </section>
  );
}
