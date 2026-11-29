# Arzi · अर्ज़ी

**Bolo, arzi taiyaar.** Speak in your own language, and your form fills itself.

Arzi is a voice-first form assistant for India. Photograph any paper form or PDF, answer a few plain questions out loud in Hindi, Kannada, Tamil, Bengali, Telugu, Marathi, Gujarati or English, and walk away with a print-ready application and a list of documents to attach. There is no typing anywhere in the flow. The conversation is the interface; the written form is the result.

Built for the Scaler × Wispr Flow **India Runs on Voice** hackathon (track: Everyday access, with a Civic services overlap).

![Arzi landing page](docs/screenshots/landing.png)

## Why

Every important moment in an Indian citizen's life runs through a form: a bank account, a ration card, a scholarship, a pension, a hospital admission. Almost all of these forms are printed in English or formal Hindi, yet only about one in ten Indians speaks English. So people pay a cyber-café or counter operator to fill the form, wait in line, and come back when a small mistake gets it rejected. The form, not the eligibility, is what keeps people out.

Arzi meets people where they already are: fluent speakers, hesitant readers, and the family member who does everyone's paperwork.

## What it does

| Step | What happens |
| --- | --- |
| **Form** | Drop a photo or PDF of any form, take a photo on a phone, or pick one of three bundled samples (bank account opening, ration card, post-matric scholarship). Choose the language you want to talk in. |
| **Fields** | Arzi reads the form and returns every field with a plain spoken question ("What is the full name of your father, or your husband if you are married?"), a hint for confusing fields, option aliases, the documents to attach, and where on the page each answer goes. |
| **Talk** | Arzi asks each question aloud and listens, while the form fills in live beside the mic. Say *peeche* to go back, *chhodo* to skip, *dobara* to hear it again, *matlab* for the hint. Answer several things in one breath ("mera naam Ram Kumar hai, date of birth 15 August 1985, mobile 9876543210") and Arzi captures them all, says what it got, and skips ahead. Numbers said in words, dates like "pandrah agast unnees sau pachasi", and Devanagari names all come out the way the form expects. Digit-heavy answers are read back before moving on. No microphone? **Simulate voice** runs realistic messy transcripts through the exact same pipeline. |
| **Review** | Every answer in one list with its native-script form. "Arzi noticed" shows what the answers imply: an income certificate when income is under the welfare threshold, a guardian's signature for a minor, Form 60 when there is no PAN, a polite double-check when the PIN code and the address disagree. Re-ask any field by voice, correct it with a tap, or have the whole form read back aloud. |
| **Print** | A PDF with the answers written into the original form's boxes (when positions are known) plus a clean typed copy with the document checklist (including documents Arzi added) and declaration. Download, print, or export the data as JSON. |

## Live demo (no key, no microphone needed)

**Live: https://scaler-pi.vercel.app/** (Vercel, redeployed on every push to `main`; settings in [vercel.json](vercel.json)).

**Demo video (2:44): https://youtu.be/e-F65xNnC58**

Everything a judge needs runs in the browser: sample forms, the rules engine, Simulate voice, the live form, the nudges and the PDF. Talking into a microphone works there too in Chrome. Photographed forms are read on the device with in-browser OCR, so even photo reading needs no key. For smarter reading (PDFs too), all eight languages and AI answer checks, deploy the API with `render.yaml` on Render, add a free `GEMINI_API_KEY` there, and set `VITE_API_BASE` to the API's URL in the Vercel project.

Try it with the sample form photo in [docs/sample-form/pension-form.png](docs/sample-form/pension-form.png): download it, upload it in the app, and watch Arzi find all twelve fields.

<p>
  <img src="docs/screenshots/talk.png" alt="Talk step" width="49%" />
  <img src="docs/screenshots/review.png" alt="Review step" width="49%" />
</p>

## Quick start

Prerequisites: Node 20.19+ (22 recommended) and Chrome or Edge for voice.

```bash
git clone https://github.com/sanjaysaini383/scaler.git arzi
cd arzi
npm install
npm run dev
```

Open http://localhost:5173. The sample forms work with no API key at all.

Optional: plug in a free AI model for smarter photo reading (PDFs too), questions in all eight languages, and AI checks on names and addresses. The easiest is a free Google Gemini key, no card needed, from https://aistudio.google.com/apikey:

```bash
cp server/.env.example server/.env
# put GEMINI_API_KEY=... in server/.env, then restart npm run dev
```

Production build and single-origin serve:

```bash
npm run build
npm start        # serves client/dist and the API on :8787
```

### Handy links while developing

| URL | Opens |
| --- | --- |
| `/app?form=sample-bank-savings` | Bank form at the Fields step |
| `/app?form=sample-ration-card&lang=hi&step=talk` | Straight into the Hindi conversation |
| `/app?form=sample-bank-savings&demo=1` | Prefilled answers at Review (no microphone needed) |
| `/app?form=sample-bank-savings&demo=1&step=print` | Prefilled answers at Print |

## How it is built

```
client/   Vite · React 19 · TypeScript · Tailwind v4 · framer-motion · zustand · pdf-lib
server/   Express 5 · TypeScript · pluggable AI: Gemini, Groq, Ollama, any OpenAI-compatible API, or Claude
OCR       tesseract.js (WebAssembly, in the browser) for zero-key photo reading
```

**Voice** uses the browser's Web Speech API for recognition and synthesis, so the prototype runs with no audio backend and supports the Indian BCP-47 locales Chrome ships (hi-IN, kn-IN, ta-IN, bn-IN, te-IN, mr-IN, gu-IN, en-IN). The hooks are small and promise-based; swapping in Bhashini or Sarvam AI is a matter of implementing `listen()` and `speak()`.

**Answer interpretation is rules-first.** `client/src/engine` understands Indic digit characters, Hindi number words 0 to 99 in Devanagari and loose Latin spellings, Indian grouping (ek lakh bees hazaar), "double"/"triple" digit runs, spoken dates in several shapes, option aliases, voice commands, and Devanagari-to-Latin transliteration with schwa deletion. It validates phone, PIN and Aadhaar lengths and asks for a repeat in the user's language. It is instant and free, and the whole app works offline on it.

**One breath, many fields.** `engine/multi.ts` recognises spoken anchors ("naam", "pita ka naam", "date of birth", "mobile number", "pin code", "aamdani") in Hindi, Hinglish and English, splits the utterance between them, validates each slice with the same rules, and the conversation stores every capture, flashes the boxes on the live form, says "Got your name, date of birth and mobile number", and moves to the next empty field. `POST /api/extract-batch` lets the AI model add what the anchors missed; rules keep the final say on digits and dates.

**Civic nudges** (`engine/nudges.ts`) turn answers into guidance: income thresholds, age-based signature rules, PIN code versus address state checks (spoken as a double-check mid-conversation), missing PAN, caste certificate in the student's own name.

**AI takes over where spelling and judgement matter, when you have it.** Free-text answers (names, addresses, institutions) and anything the rules were unsure about go to `POST /api/validate`, which returns the value to write or a spoken clarification. The server never loosens a hard rule: a ten-digit phone is still ten digits after the model has looked at it. Form reading (`/api/extract`, vision + structured outputs) and question localisation (`/api/localize`) run on the same model. Every route answers 503 without a model so the client falls back cleanly.

**Pick any AI provider, or none.** `server/src/llm.ts` puts one interface over Google Gemini (free key, reads photos and PDFs), Groq (free key), Ollama (runs on your machine, no key), any OpenAI-compatible endpoint such as OpenRouter or LM Studio, and Anthropic Claude. The first one configured in `server/.env` is used; see `server/.env.example`. Providers without schema-constrained output get the JSON Schema in the prompt, and their answers are repaired and validated with zod before use.

**Photos without any AI.** With no model, or on the static live site, `engine/ocr.ts` runs Tesseract in the browser (English, Hindi and the script of the chosen language) and `forms/detect.ts` matches the printed labels against a library of about thirty common Indian form fields in English and Hindi. Bilingual labels are merged, headers, declarations and the office-use section are ignored, and the blank to the right of each label becomes the box the answer is written into on the live form and in the PDF.

**The PDF is built in the browser** with pdf-lib: the original image or PDF with answers overlaid at the extracted bounding boxes, then a typed copy. Nothing leaves the device except the form image sent to the API for reading, and that only when a key is configured.

More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project layout

```
client/src
  components/   UI primitives (Button, Badge, MicOrb, Waveform, LanguagePicker), the live form preview, nudges, Simulate voice and the shell
  pages/landing Hero with a looping conversation demo, how-it-works, languages, why voice, use cases
  pages/app     Workspace with the five steps and the stepper
  forms/        FormSchema types, three sample forms with Hindi/English questions, demo answers
  engine/       numerals, dates, transliteration, commands, validation, AI bridge, on-device OCR, conversation hook
  voice/        Web Speech recognition and synthesis hooks
  export/       PDF, JSON and download helpers
  store/        zustand session store
server/src
  routes/       extract, extract-batch, localize, validate
  llm.ts        one interface over Gemini, Groq, Ollama, OpenAI-compatible APIs and Claude
  prompts.ts    stable, cacheable system prompts
  schemas.ts    zod schemas for structured outputs and request bodies
```

## Browser support

Voice needs Chrome or Edge on desktop, or Chrome on Android, over https or localhost. Firefox and Safari show questions as text and accept typed answers. Speech quality for Indic languages depends on the voices installed on the device; the UI says so when no matching voice is found.

## Roadmap

- Server-side Indic speech via Bhashini or Sarvam AI for consistent quality across devices and dialects
- Native-script rendering in the PDF (needs HarfBuzz shaping for conjuncts and matras)
- A library of the twenty most common central and state forms, pre-extracted and verified
- A Common Service Centre operator mode: one device, many applicants, printed in batches
- Installable PWA with the rules engine and samples cached for low-connectivity use

## Hackathon notes

**Problem.** Forms assume the applicant can read the form. Most people who need these services can speak fluently but read hesitantly, and they pay intermediaries ₹20 to ₹200 per form for help that often introduces the errors that get applications rejected.

**Why voice-first, not voice-added.** A typed app with a mic button still asks people to read labels and menus. Arzi inverts that: the conversation is the interface and the written form is the output.

**Impact we will measure.** Forms completed without help, rejections avoided, rupees saved on intermediary fees, and minutes saved per application.

## License

MIT. See [LICENSE](LICENSE).
