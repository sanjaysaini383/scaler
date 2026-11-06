import { cn } from "@/lib/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9", className)} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#E07A1F" />
      <rect x="18" y="12" width="28" height="40" rx="4" fill="#FBF7EF" />
      <rect x="24" y="22" width="16" height="3" rx="1.5" fill="#1E1B4B" />
      <rect x="24" y="30" width="16" height="3" rx="1.5" fill="#1E1B4B" />
      <rect x="24" y="38" width="10" height="3" rx="1.5" fill="#1E1B4B" />
      <circle cx="44" cy="46" r="9" fill="#1F8A5B" />
      <rect x="42" y="40" width="4" height="8" rx="2" fill="#FBF7EF" />
      <path d="M40 46a4 4 0 0 0 8 0" fill="none" stroke="#FBF7EF" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-2xl font-semibold leading-none tracking-tight">
        Arzi
        <span className="ml-1.5 align-middle font-indic text-sm font-medium text-ink-500">अर्ज़ी</span>
      </span>
    </span>
  );
}
