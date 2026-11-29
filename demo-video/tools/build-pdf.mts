// Builds the filled PDF with the app's own builder. Run from client/ so the @/ aliases resolve:
//   cd client && npx tsx ../demo-video/tools/build-pdf.mts
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../../", import.meta.url));
const { buildFilledPdf } = await import(new URL("../../client/src/export/pdf.ts", import.meta.url).href);
const cache = JSON.parse(fs.readFileSync(REPO + "demo-video/project/assets/footage/api-cache.json", "utf8"));
const patch = JSON.parse(Object.entries(cache).find(([k]) => k.startsWith("/api/extract "))[1].body).form;
// The recorded take used the app's JPEG of this page; the PNG gives the same layout.
const png = fs.readFileSync(REPO + "docs/sample-form/pension-form.png").toString("base64");
const form = { id: "upload", source: "upload", ...patch, image: { dataUrl: "data:image/png;base64," + png, mediaType: "image/png", width: 1240, height: 1754 } };
const values = {
  name_of_applicant: ["RAM KUMAR", "राम कुमार"], fathers_husbands_name: ["SHYAM KUMAR", "श्याम कुमार"], date_of_birth: ["15/08/1955"], gender: ["MALE"],
  mobile_no: ["9988776655"], aadhaar_no: ["2345 6789 0123"], address: ["MAKAN NUMBER 12, GANDHI NAGAR, VARANASI"], district: ["VARANASI"],
  pin_code: ["221001"], annual_family_income: ["96,000"], bank_account_no: ["30123456789"], ifsc: ["SBIN0001234"], place: ["VARANASI"], date: ["29/11/2026"],
};
const answers = Object.fromEntries(Object.entries(values).map(([id, [value, native]]) => [id, { fieldId: id, value, native, transcript: value, confidence: "high", source: "voice" }]));
const missing = form.fields.filter((f) => !answers[f.id]).map((f) => f.id);
const bytes = await buildFilledPdf(form, answers, "hi");
fs.writeFileSync(REPO + "demo-video/project/assets/stills/filled-form.pdf", bytes);
console.log("pdf", bytes.length, "bytes; fields without answers:", missing.join(",") || "none");
