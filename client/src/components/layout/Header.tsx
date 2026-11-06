import { Link, NavLink } from "react-router-dom";
import { ArrowRight, Mic } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/cn";

const links = [
  { to: "/#how", label: "How it works" },
  { to: "/#languages", label: "Languages" },
  { to: "/#why", label: "Why voice" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 glass border-b border-paper-300/70">
      <Container className="flex h-16 items-center justify-between">
        <Link to="/" aria-label="Arzi home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {links.map((l) => (
            <a
              key={l.to}
              href={l.to}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:bg-paper-200 hover:text-ink-900"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <NavLink to="/app">
          {({ isActive }) => (
            <Button
              size="sm"
              variant={isActive ? "indigo" : "primary"}
              leading={<Mic className="size-4" aria-hidden />}
              trailing={<ArrowRight className={cn("size-4", isActive && "hidden")} aria-hidden />}
            >
              {isActive ? "Filling a form" : "Open Arzi"}
            </Button>
          )}
        </NavLink>
      </Container>
    </header>
  );
}
