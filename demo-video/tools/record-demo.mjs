// Records Arzi demo footage: node record-demo.mjs <capture|replay> [speak-durations.json]
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../../", import.meta.url));

const BASE = "http://localhost:5173";
const OUT = REPO + "demo-video/project/assets/footage/";
const SHOTS = OUT + "stills/";
const FORM = REPO + "docs/sample-form/pension-form.png";
const W = 1600, H = 900, DSF = 1.6, FPS = 30;
const MODE = process.argv[2] === "replay" ? "replay" : "capture";
const CACHE = OUT + "api-cache.json";
const cache = MODE === "replay" ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
fs.mkdirSync(SHOTS, { recursive: true });
const speakMs = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], "utf8")) : null;
const hearMs = MODE === "replay" && fs.existsSync(OUT + "timing.json") ? JSON.parse(fs.readFileSync(OUT + "timing.json", "utf8")).hearMs : {};

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--hide-scrollbars"] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF });
const page = await ctx.newPage();
// Capture every AI answer in one pass; replay them in the next so both takes behave identically.
await page.route("**/api/**", async (route) => {
  const req = route.request();
  if (req.method() !== "POST") return route.continue();
  const key = new URL(req.url()).pathname + " " + (req.postData() ?? "");
  const id = key.length > 400 ? key.slice(0, 200) + "#" + key.length + "#" + key.slice(-180) : key;
  if (MODE === "replay") {
    const hit = cache[id];
    if (hit) return route.fulfill({ status: hit.status, contentType: "application/json", body: hit.body });
    console.log("cache miss:", id.slice(0, 120));
    return route.continue();
  }
  const res = await route.fetch();
  const body = await res.text();
  cache[id] = { status: res.status(), body };
  return route.fulfill({ response: res, body });
});
const cdp = await ctx.newCDPSession(page);
const log = { marks: [], clips: {}, appEvents: [], timeOrigin: 0 };
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const mark = (name, extra) => {
  log.marks.push({ name, t: Date.now(), ...extra });
  console.log(((Date.now() - (log.clips.app?.start ?? Date.now())) / 1000).toFixed(1).padStart(6), "s", name, extra?.text ?? "");
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- constant-frame-rate recorder: latest screencast frame, piped to ffmpeg 30x a second ----
let last = null;
cdp.on("Page.screencastFrame", async ({ data, sessionId }) => {
  last = Buffer.from(data, "base64");
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
});
async function record(name, fn) {
  const file = OUT + name + ".mp4";
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
    "-vf", "scale=" + W * DSF + ":" + H * DSF + ":flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12", "-r", String(FPS), file]);
  ff.stderr.on("data", (d) => process.stderr.write("[ffmpeg] " + d));
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });
  const start = Date.now();
  let written = 0;
  const pump = () => {
    if (!last) return;
    const due = Math.floor(((Date.now() - start) * FPS) / 1000);
    while (written <= due) { ff.stdin.write(last); written++; }
  };
  const timer = setInterval(pump, 8);
  log.clips[name] = { start, file };
  try {
    await fn();
  } finally {
    clearInterval(timer);
    pump();
    await cdp.send("Page.stopScreencast");
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    log.clips[name].end = Date.now();
    log.clips[name].frames = written;
    console.log("clip", name, ((Date.now() - start) / 1000).toFixed(1) + "s", written, "frames");
  }
}

async function smoothScroll(to, ms) {
  await page.evaluate(([to, ms]) => new Promise((done) => {
    const from = window.scrollY, t0 = performance.now();
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      window.scrollTo(0, from + (to - from) * ease(k));
      k < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  }), [to, ms]);
}
const shot = (name) => page.screenshot({ path: SHOTS + name + ".png" });
// Click without letting the browser scroll the button into view.
const press = (sel) => page.locator(sel).first().evaluate((el) => el.click());

// ---- what the applicant says, by what is being asked ----
const said = { mobile: 0, pincode: 0 };
function utteranceFor(label, lastSpoken) {
  const l = label.toLowerCase();
  if (/पिन कोड .* का है, लेकिन/.test(lastSpoken) || /is in .* but the address/.test(lastSpoken)) return "नहीं, गलत है";
  if (/father|husband|पिता|पति/.test(l)) return "श्याम कुमार";
  if (/name|नाम/.test(l)) return "मेरा नाम राम कुमार है, पिता का नाम श्याम कुमार, और date of birth पंद्रह अगस्त उन्नीस सौ पचपन";
  if (/birth|dob|जन्म/.test(l)) return "पंद्रह अगस्त उन्नीस सौ पचपन";
  if (/gender|sex|लिंग/.test(l)) return "पुरुष";
  if (/mobile|phone|मोबाइल/.test(l)) return said.mobile++ === 0 ? "नौ आठ सात छह पाँच चार तीन दो एक" : "डबल नौ, डबल आठ, डबल सात, डबल छह, डबल पाँच";
  if (/aadh|आधार/.test(l)) return "दो तीन चार पाँच, छह सात आठ नौ, शून्य एक दो तीन";
  if (/address|पता/.test(l)) return "मकान नंबर 12, गांधी नगर, वाराणसी";
  if (/district|जिला|ज़िला/.test(l)) return "वाराणसी";
  if (/pin|पिन/.test(l)) return said.pincode++ === 0 ? "चार शून्य शून्य शून्य शून्य एक" : "दो दो एक शून्य शून्य एक";
  if (/income|आय/.test(l)) return "साल का लगभग छियानवे हज़ार रुपये";
  if (/account|खाता/.test(l)) return "खाता नंबर तीन शून्य एक दो तीन चार पाँच छह सात आठ नौ";
  if (/ifsc/.test(l)) return "SBIN 0001234";
  if (/place|स्थान/.test(l)) return "वाराणसी";
  if (/date|तारीख|दिनांक/.test(l)) return "उनतीस नवंबर दो हज़ार छब्बीस";
  return "पता नहीं";
}

async function appEvents() {
  return page.evaluate(() => (window.__arziEvents ?? []).slice());
}

// ---------------------------------------------------------------------------
await page.goto(BASE + "/?fakemic=1", { waitUntil: "networkidle" });
if (speakMs) await page.addInitScript((m) => { window.__arziSpeakMs = m; }, speakMs);
log.timeOrigin = await page.evaluate(() => performance.timeOrigin);

// 1. Landing
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await sleep(800);
await record("landing", async () => {
  await sleep(6500);
  await smoothScroll(760, 1800);
  await sleep(2500);
});

// 2. The whole app flow in one take
await page.goto(BASE + "/app", { waitUntil: "networkidle" });
log.timeOrigin = await page.evaluate(() => performance.timeOrigin);
if (speakMs) await page.evaluate((m) => { window.__arziSpeakMs = m; }, speakMs);
await sleep(800);

await record("app", async () => {
  mark("intake");
  await sleep(2500);
  await page.setInputFiles('input[type=file][accept*="application/pdf"]', FORM);
  mark("upload");
  await page.waitForSelector("text=fields found", { timeout: 240000 });
  mark("fields");
  await sleep(2500);
  await shot("fields");
  const bottom = await page.evaluate(() => document.body.scrollHeight - window.innerHeight);
  await smoothScroll(Math.min(bottom, 620), 2600);
  await sleep(1200);
  await smoothScroll(0, 1200);
  await sleep(600);
  await press("button:has-text('Start talking')");
  mark("talk");
  await page.waitForSelector("text=Question 1 of", { timeout: 15000 });
  await sleep(1500);
  await press("button:has-text('Start the conversation')");
  mark("start");

  // Conversation: whenever Arzi listens, answer what was asked.
  let lastListen = 0;
  const deadline = Date.now() + 6 * 60 * 1000;
  while (Date.now() < deadline) {
    const step = await page.evaluate(() => document.querySelector("[aria-current=step]")?.textContent ?? "");
    if (!/Talk/.test(step)) break;
    const ev = await appEvents();
    const listens = ev.filter((e) => e.type === "listen").length;
    const hears = ev.filter((e) => e.type === "hear").length;
    if (listens > lastListen && listens > hears) {
      lastListen = listens;
      const lastSpoken = [...ev].reverse().find((e) => e.type === "speak")?.text ?? "";
      const label = await page.evaluate(() => {
        const badge = [...document.querySelectorAll("span")].find((s) => /^Question \d+ of \d+$/.test(s.textContent ?? ""));
        return badge?.parentElement?.querySelector("span.flex")?.textContent ?? badge?.parentElement?.textContent ?? "";
      });
      const text = utteranceFor(label, lastSpoken);
      await sleep(1100);
      const ok = await page.evaluate(([t, ms]) => window.__arziHear?.(t, ms ?? undefined), [text, hearMs[text] ?? null]);
      mark("say", { text, label, ok });
      if (/राम कुमार है/.test(text)) {
        await page.waitForFunction(() => /(\d+) of \d+ answered/.exec(document.body.innerText)?.[1] >= 3, null, { timeout: 30000 }).catch(() => {});
        await sleep(900);
        await shot("talk-one-breath");
      }
      if (/नहीं, गलत है/.test(text)) await shot("talk-pin-check");
    }
    await sleep(150);
  }
  mark("review");
  await page.waitForSelector("text=Let us check everything", { timeout: 20000 });
  await sleep(2500);
  await shot("review");
  await smoothScroll(520, 2200);
  await sleep(1500);
  await smoothScroll(0, 1200);
  await sleep(500);
  await press("button:has-text('Read it all back')");
  mark("readback");
  await sleep(6000);
  await press("button:has-text('Stop reading')").catch(() => {});
  await sleep(800);
  const printBtn = page.locator("button:has-text('Make the printable form')");
  await printBtn.scrollIntoViewIfNeeded();
  await sleep(600);
  await printBtn.click();
  mark("print");
  await page.waitForSelector("text=Your form is ready to print", { timeout: 30000 });
  await sleep(4000);
  await shot("print");
  await smoothScroll(500, 2000);
  await sleep(1500);
  await smoothScroll(0, 1200);
  await sleep(1500);
});

// Save the filled PDF itself for the edit.
const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }).catch(() => null), page.click("button:has-text('Download PDF')").catch(() => {})]);
if (dl) await dl.saveAs(OUT + "filled-form.pdf");

log.appEvents = (await appEvents()).map((e) => ({ ...e, epoch: Math.round(log.timeOrigin + e.t) }));
fs.writeFileSync(OUT + "recording-log-" + MODE + ".json", JSON.stringify(log, null, 2));
if (MODE === "capture") fs.writeFileSync(CACHE, JSON.stringify(cache));
console.log("errors:", errors.length ? errors : "none");
await browser.close();
