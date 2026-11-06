import { cn } from "@/lib/cn";

interface WaveformProps {
  active: boolean;
  bars?: number;
  className?: string;
  tone?: "saffron" | "indigo" | "paper";
}

const tones = {
  saffron: "bg-saffron-500",
  indigo: "bg-indigo-700",
  paper: "bg-paper-50",
};

/** A small animated equalizer used wherever Arzi is listening. */
export function Waveform({ active, bars = 9, className, tone = "saffron" }: WaveformProps) {
  return (
    <div className={cn("flex h-6 items-end gap-[3px]", className)} aria-hidden>
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn("w-[3px] origin-bottom rounded-full animate-bars", tones[tone])}
          style={{
            height: 8 + ((i * 7) % 16) + "px",
            animationDelay: i * 90 + "ms",
            animationPlayState: active ? "running" : "paused",
            opacity: active ? 1 : 0.35,
          }}
        />
      ))}
    </div>
  );
}
