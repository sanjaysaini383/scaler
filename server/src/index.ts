import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODEL, isClaudeConfigured } from "./claude.js";
import { extractRouter } from "./routes/extract.js";
import { localizeRouter } from "./routes/localize.js";
import { validateRouter } from "./routes/validate.js";
import { extractBatchRouter } from "./routes/extract-batch.js";

// Load server/.env when present (Node 20.12+). No dotenv dependency needed.
try {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const envPath = path.resolve(here, "..", ".env");
  if (fs.existsSync(envPath)) process.loadEnvFile?.(envPath);
} catch {
  /* ignore: env file is optional */
}

const app = express();
const PORT = Number(process.env.PORT ?? 8787);

app.use(cors());
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "arzi-api",
    claude: isClaudeConfigured(),
    model: isClaudeConfigured() ? MODEL : null,
    time: new Date().toISOString(),
  });
});

app.use("/api", extractRouter);
app.use("/api", localizeRouter);
app.use("/api", validateRouter);
app.use("/api", extractBatchRouter);

// In production, serve the built client from the same origin.
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "..", "..", "client", "dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : "Unexpected error";
  const status = typeof err === "object" && err && "status" in err ? Number((err as { status: number }).status) : 500;
  res.status(Number.isFinite(status) ? status : 500).json({ error: message });
});

app.listen(PORT, () => {
  console.log("[arzi] api listening on http://localhost:" + PORT);
  console.log("[arzi] claude " + (isClaudeConfigured() ? "configured (" + MODEL + ")" : "not configured; offline rules only"));
});
