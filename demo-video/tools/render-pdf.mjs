import { chromium } from "playwright-core";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../../", import.meta.url));
const PDF = REPO + "demo-video/project/assets/stills/filled-form.pdf";
const OUT = REPO + "demo-video/project/assets/stills/";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const page = await browser.newPage();
await page.setContent("<html><body style='margin:0;background:#fff'></body></html>");
const b64 = fs.readFileSync(PDF).toString("base64");
const pngs = await page.evaluate(async (b64) => {
  const pdfjs = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
  const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const doc = await pdfjs.getDocument({ data }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const p = await doc.getPage(i);
    const vp = p.getViewport({ scale: 1800 / p.getViewport({ scale: 1 }).height });
    const c = document.createElement("canvas");
    c.width = Math.round(vp.width);
    c.height = Math.round(vp.height);
    await p.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    out.push(c.toDataURL("image/png"));
  }
  return out;
}, b64);
pngs.forEach((d, i) => fs.writeFileSync(OUT + "pdf-page-" + (i + 1) + ".png", Buffer.from(d.split(",")[1], "base64")));
console.log("rendered", pngs.length, "pages");
await browser.close();
