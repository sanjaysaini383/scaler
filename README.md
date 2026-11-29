<div align="center">

<img src="client/public/favicon.svg" width="88" alt="Arzi logo" />

# Arzi · अर्ज़ी

**Fill any Indian form by speaking.**

*Bolo, arzi taiyaar.* Speak in your language, and your form is ready.

[![Live demo](https://img.shields.io/badge/live%20demo-scaler--pi.vercel.app-E07A1F?style=flat-square&logo=vercel&logoColor=white)](https://scaler-pi.vercel.app/)
[![Demo video](https://img.shields.io/badge/demo%20video-2%3A44-FF0000?style=flat-square&logo=youtube&logoColor=white)](https://youtu.be/e-F65xNnC58)
[![CI](https://img.shields.io/github/actions/workflow/status/sanjaysaini383/scaler/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/sanjaysaini383/scaler/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2b6cb0?style=flat-square)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520.19-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)

[**Live demo**](https://scaler-pi.vercel.app/) · [**Demo video**](https://youtu.be/e-F65xNnC58) · [**Pitch deck**](docs/arzi-pitch-deck.pdf) · [**Architecture**](docs/ARCHITECTURE.md)

</div>

<br />

![Arzi landing page](docs/screenshots/landing.png)

## Overview

Every important moment in an Indian citizen's life runs through a form: a bank account, a ration card, a pension, a scholarship. Almost all of them are printed in English or formal Hindi, yet only about **one in ten Indians speaks English** (Census 2011). People pay a cyber-café or counter operator **₹20–200 per form**, wait in line, and come back when a wrong date format or a missing PIN code gets the application rejected. The form, not the eligibility, is what keeps people out.

**Arzi turns any paper form into a conversation.** Photograph the form, answer plain questions out loud in your own language, and walk away with your answers written onto the original page, plus a checklist of documents to carry. There is no typing anywhere in the flow: the conversation is the interface, and the written form is the result.

It is built for fluent speakers who read hesitantly, and for the family member or Common Service Centre operator who fills in everyone's forms today.

## Demo

<a href="https://youtu.be/e-F65xNnC58"><img src="docs/screenshots/demo-video.jpg" alt="Watch the Arzi demo video" width="100%" /></a>

<p align="center"><sub><b>▶ Watch the 2:44 demo.</b> One real take of the app: Arzi reads a photographed pension form, asks the questions in Hindi, captures three answers from one sentence, catches a missing mobile digit, double-checks a PIN code from the wrong state, and prints the filled form.</sub></p>

**Try it yourself at [scaler-pi.vercel.app](https://scaler-pi.vercel.app/).** No account, key or microphone is needed: pick a sample form and use **Simulate voice**, or download the [sample pension form](docs/sample-form/pension-form.png), upload it, and watch Arzi find every field.

## How it works

| | Step | What happens |
| :-: | --- | --- |
| 1 | **Form** | Photograph a paper form, upload a photo or PDF, or pick a bundled sample (bank account, ration card, post-matric scholarship). Choose the language to talk in. |
| 2 | **Fields** | Arzi finds every field, writes a plain spoken question for it, and works out where on the page each answer belongs and which documents to attach. |
| 3 | **Talk** | Arzi asks each question aloud and listens, while the form fills in live beside the microphone. |
| 4 | **Review** | Every answer in one list, in Latin and native script, with "Arzi noticed" guidance. Re-ask any field by voice or correct it with a tap. |
| 5 | **Print** | A PDF with the answers written into the original form's boxes, followed by a typed copy, the documents checklist and the declaration. |

<p>
  <img src="docs/screenshots/talk.png" alt="The Talk step: a question in Hindi beside the live form" width="49%" />
  <img src="docs/screenshots/review.png" alt="The Review step with Arzi's notices" width="49%" />
</p>

## Features

- **Eight languages.** Hindi, English, Kannada, Tamil, Bengali, Telugu, Marathi and Gujarati.
- **Many answers in one breath.** *"Mera naam Ram Kumar hai, date of birth 15 August 1985, mobile 9876543210"* fills three fields at once; Arzi says what it captured and moves on.
- **Numbers are never guessed.** Digits in words, *double* and *triple* runs, Indian grouping (*ek lakh bees hazaar*) and spoken dates (*pandrah agast unnees sau pachasi*) are parsed by rules. Phone, Aadhaar and PIN numbers are read back, and a missing digit is asked again, one digit at a time.
- **Civic nudges.** The answers imply what the application needs: an income certificate below the welfare threshold, a guardian's signature for a minor, Form 60 without a PAN, and a polite double-check when the PIN code and the address are in different states.
- **Commands in plain words.** *peeche* to go back, *chhodo* to skip, *dobara* to hear it again, *matlab* for a hint.
- **Prints on the original form.** Answers land in their boxes on the page the office already accepts, so nothing on the government side has to change.
- **Works with no key and no server.** Photos are read on the device with in-browser OCR, every answer is checked by rules, and the PDF is built in the browser.
- **Any AI provider, or none.** Gemini, Groq, Ollama, any OpenAI-compatible API or Claude can add smarter form reading and answer checks.

## Architecture

```mermaid
flowchart LR
    A["Photo or PDF<br/>of any form"] --> B{"AI model<br/>configured?"}
    B -->|yes| C["AI reads the form<br/>vision + structured output"]
    B -->|no| D["On-device OCR<br/>tesseract.js + label library"]
    C --> E["Fields, spoken questions,<br/>answer boxes, documents"]
    D --> E
    E --> F["Voice loop<br/>Web Speech API"]
    F --> G["Rules engine<br/>numbers, dates, names"]
    G -.->|free text or unsure| H["AI check<br/>never loosens a rule"]
    G --> I["Review<br/>and civic nudges"]
    H --> I
    I --> J["PDF built in the browser<br/>pdf-lib"]
```

Four principles shape the design:

1. **Rules first.** `client/src/engine` understands Indic digits, Hindi number words, spoken dates, option aliases, voice commands and Devanagari-to-Latin transliteration. It is instant, free and works offline.
2. **AI is optional and bounded.** Free-text answers such as names and addresses, and anything the rules are unsure of, can go to a model. The model can never loosen a hard rule: a ten-digit phone number is still ten digits after it has looked.
3. **Graceful fallback.** Every AI route answers `503` when no model is configured, and the client continues on rules and on-device OCR.
4. **One interface for every provider.** `server/src/llm.ts` wraps Gemini, Groq, Ollama, OpenAI-compatible APIs and Claude. Answers are validated with zod before use.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4, Framer Motion, Zustand, React Router |
| Voice | Web Speech API for recognition and synthesis, using Indian locales (`hi-IN`, `ta-IN`, `bn-IN` and others) |
| Form reading | tesseract.js on the device; optional AI vision with structured output |
| PDF | pdf-lib, entirely in the browser |
| API (optional) | Node.js, Express 5, TypeScript, zod |
| AI providers (optional) | Google Gemini, Groq, Ollama, OpenAI-compatible APIs, Anthropic Claude |
| Hosting | Vercel for the client; Render for client and API together |

## Getting started

### Prerequisites

- Node.js 20.19 or later (22 recommended)
- Chrome or Edge for voice input

### Install and run

```bash
git clone https://github.com/sanjaysaini383/scaler.git
cd scaler
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The web app runs on port 5173 and the API on 8787. Everything works without a key.

### Enable AI (optional)

Copy the example environment file and set **one** provider. A free Google Gemini key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) is the simplest choice and needs no card.

```bash
cp server/.env.example server/.env
```

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini (recommended, free). Reads photos and PDFs. |
| `GROQ_API_KEY` | Groq (free). Text by default; set `GROQ_VISION_MODEL` for photos. |
| `OLLAMA_MODEL` | A model running locally with Ollama. No key needed. |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Any OpenAI-compatible API, such as OpenRouter or LM Studio. |
| `ANTHROPIC_API_KEY` | Anthropic Claude. |
| `LLM_PROVIDER` | Forces a provider: `gemini`, `groq`, `ollama`, `openai-compatible`, `anthropic` or `none`. |
| `PORT` | API port. Defaults to `8787`. |

See [server/.env.example](server/.env.example) for model overrides.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the web app and the API with hot reload. |
| `npm run build` | Builds the client and the server for production. |
| `npm start` | Serves the built client and the API from one origin on port 8787. |
| `npm run typecheck` | Type-checks both workspaces. |

### Try it without a microphone

| Path | Opens |
| --- | --- |
| `/app?form=sample-bank-savings` | The bank form at the Fields step |
| `/app?form=sample-ration-card&lang=hi&step=talk` | Straight into the Hindi conversation |
| `/app?form=sample-bank-savings&demo=1` | Prefilled answers at the Review step |
| `/app?form=sample-bank-savings&demo=1&step=print` | Prefilled answers at the Print step |

## Deployment

**Vercel (client only, no keys).** Import the repository in Vercel. [vercel.json](vercel.json) builds the client and serves it as a single-page app. This is how the [live demo](https://scaler-pi.vercel.app/) runs.

**Render (client and API on one origin).** Create a Blueprint from this repository; [render.yaml](render.yaml) builds both and serves them together. Add `GEMINI_API_KEY` in the dashboard to enable AI.

To give the Vercel client AI features, deploy the API on Render and set `VITE_API_BASE` to its URL in the Vercel project.

## API reference

The API is optional. Each AI route returns `503` with a clear message when no model is configured.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Status, and which AI provider and model are active |
| `POST` | `/api/extract` | Reads a form photo or PDF into fields, questions, answer boxes and documents |
| `POST` | `/api/extract-batch` | Finds every field answered in one spoken sentence |
| `POST` | `/api/localize` | Translates questions into the chosen language |
| `POST` | `/api/validate` | Checks a free-text answer, or returns a spoken clarification |

## Privacy

- **No AI configured (as on the live demo):** the form photo, the answers and the PDF stay in the browser. Speech recognition uses the browser's own speech service; in Chrome, audio is processed by Google.
- **AI configured:** the form photo is sent to the chosen provider to be read, and free-text answers and multi-answer sentences are sent to be checked. A single phone, Aadhaar or PIN answer is checked by on-device rules only, and any number a model returns must pass the same rules.
- **Nothing is stored on a server.** The API keeps no database and writes no files.

## Project structure

```
client/src
├── components/     UI primitives, live form preview, nudges, Simulate voice, app shell
├── pages/landing/  Landing page
├── pages/app/      The five-step workspace
├── forms/          Form schema types, on-device field detection, sample forms
├── engine/         Rules engine, conversation, OCR, civic nudges, API client
├── voice/          Speech recognition and synthesis hooks
├── export/         PDF, JSON and download helpers
└── store/          Session state
server/src
├── routes/         extract, extract-batch, localize, validate
├── llm.ts          One interface over every AI provider
├── prompts.ts      System prompts
└── schemas.ts      zod schemas for requests and structured output
docs/               Architecture, pitch deck, screenshots, sample form
```

## Browser support

| Browser | Experience |
| --- | --- |
| Chrome or Edge, desktop | Full voice: Arzi speaks and listens |
| Chrome, Android | Full voice |
| Firefox, Safari | Questions are shown as text; answer by typing or with Simulate voice |

The microphone needs `https` or `localhost`. How good Indic voices sound depends on the voices installed on the device, and Arzi says so when no matching voice is found.

## Roadmap

- [ ] Server-side Indic speech with Bhashini or Sarvam AI for consistent accuracy across devices and dialects
- [ ] Native-script text in the PDF (HarfBuzz shaping for conjuncts and matras)
- [ ] A verified library of the twenty most common central and state forms
- [ ] An operator mode for Common Service Centres: one device, many applicants, printed in batches
- [ ] An installable app that works offline

## Team

Built by **Team RK** for the Scaler × Wispr Flow **India Runs on Voice** hackathon. The [pitch deck](docs/arzi-pitch-deck.pdf) covers the problem, users, dependencies and launch plan.

## License

Released under the [MIT License](LICENSE). © 2026 Sanjay Saini.
