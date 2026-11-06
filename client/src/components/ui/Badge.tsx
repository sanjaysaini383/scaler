import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Tone = "saffron" | "indigo" | "leaf" | "ink" | "rose" | "paper";

const tones: Record<Tone, string> = {
  saffron: "bg-saffron-100 text-saffron-700",
  indigo: "bg-indigo-100 text-indigo-700",
  leaf: "bg-leaf-100 text-leaf-700",
  ink: "bg-ink-900 text-paper-50",
  rose: "bg-rose-100 text-rose-600",
  paper: "bg-paper-200 text-ink-700",
};

export function Badge({ tone = "paper", className, ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide uppercase",
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
