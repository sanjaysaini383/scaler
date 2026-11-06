import express from "express";
import cors from "cors";

const app = express();
const PORT = Number(process.env.PORT ?? 8787);

app.use(cors());
app.use(express.json({ limit: "25mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "arzi-api", time: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`[arzi] api listening on http://localhost:${PORT}`);
});
