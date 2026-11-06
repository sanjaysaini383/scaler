import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import Landing from "@/pages/landing/Landing";

function Placeholder({ title }: { title: string }) {
  return (
    <Container className="py-24 text-center">
      <h1 className="text-4xl font-semibold">{title}</h1>
      <p className="mt-3 text-ink-500">Coming together, one commit at a time.</p>
    </Container>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Landing />} />
          <Route path="app" element={<Placeholder title="Workspace" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
