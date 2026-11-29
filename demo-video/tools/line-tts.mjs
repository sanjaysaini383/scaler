// node line-tts.mjs <id> <text>  — one Arzi line, same voice/model as the dialogue. cwd: video project.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../../", import.meta.url));
process.loadEnvFile(REPO + "server/.env");
const [id, text] = process.argv.slice(2);
const prompt = "Say this in clear, unhurried Hindi, as a kind, patient young woman helping an elderly man at a government counter in Varanasi:\n" + text;
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-tts-preview:generateContent", {
  method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
  body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Despina" } } } } }),
  signal: AbortSignal.timeout(120000),
});
const j = await res.json();
if (!res.ok) { console.log(id, "FAILED", res.status, j?.error?.message?.slice(0, 200)); process.exit(1); }
const p = j.candidates?.[0]?.content?.parts?.find((x) => x.inlineData);
const raw = "assets/voice/app/" + id + ".raw";
fs.writeFileSync(raw, Buffer.from(p.inlineData.data, "base64"));
const rate = /rate=(\d+)/.exec(p.inlineData.mimeType)?.[1] ?? "24000";
const wav = "assets/voice/app/" + id + ".wav";
// Trim leading/trailing silence, keep a short tail.
spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "s16le", "-ar", rate, "-ac", "1", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.1,areverse", "-ar", "44100", wav]);
fs.unlinkSync(raw);
const dur = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]).stdout.toString());
const segs = JSON.parse(fs.readFileSync("assets/voice/app/segments.json", "utf8"));
const s = segs.find((x) => x.id === id);
Object.assign(s, { text, file: wav, duration: +dur.toFixed(3), start: null, end: null, source: "single" });
fs.writeFileSync("assets/voice/app/segments.json", JSON.stringify(segs, null, 2));
console.log(id, dur.toFixed(2) + "s", text);
