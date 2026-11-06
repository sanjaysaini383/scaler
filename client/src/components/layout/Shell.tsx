import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { Footer } from "./Footer";

export function Shell() {
  return (
    <div className="flex min-h-dvh flex-col paper-grain paper-grain-after">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-indigo-900 px-4 py-2 text-sm font-medium text-paper-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
