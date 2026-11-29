# Arzi architecture

## The shape of a session

```
┌─────────┐   ┌─────────┐   ┌─────────────────────────────┐   ┌─────────┐   ┌─────────┐
│  Form   │ → │ Fields  │ → │ Talk (ask → listen → check) │ → │ Review  │ → │  Print  │
└─────────┘   └─────────┘   └─────────────────────────────┘   └─────────┘   └─────────┘
 photo/PDF     extract or     Web Speech + rules engine,        re-ask,       pdf-lib
 or sample     localise       Claude for free text              read back     + JSON
```

State lives in one zustand store (`client/src/store/session.ts`): the language, the active `FormSchema`, an `AnswerMap`, the current step, which engine is in use, and a `resumeAt` index used when Review sends the user back into the conversation at a specific field.

## Data model

`FormSchema` is the single contract between the server, the samples, and every step:

- `fields[]`: `FormField` with `id`, printed `label`, `type` (name, text, date, number, phone, pincode, aadhaar, email, address, choice, money, yesno), `required`, a `question` per language, an optional `hint`, `options` with spoken `aliases`, an optional normalised `bbox`, and `uppercase`.
- `documents[]`: what to attach, per language.
- `image`: the uploaded photo/PDF as a data URL, kept client-side for the overlay.

`Answer` keeps three things for each field: `value` (what is written on the form, usually Latin script), `native` (the user's own script when different), and the raw `transcript`, plus a confidence and whether it came from voice, typing, or was skipped.

## Conversation loop (`client/src/engine/useConversation.ts`)

A small state machine with phases `idle → speaking → listening → thinking → …`. Every asynchronous chain carries the run id it started with; pausing, jumping, re-asking or unmounting bumps the id, so a stale chain simply stops instead of racing a new one.

Per field:

1. Speak the localised question (`useSpeechSynthesis.speak`, best installed voice for the BCP-47 tag).
2. Listen once (`useSpeechRecognition.listen`, promise-based, 14 s timeout, interim captions).
3. For choice fields, try an option match first so "nahi" is an answer, not a command. Otherwise detect a command (back, skip, repeat, help, done).
4. `resolveAnswer` → rules engine, then Claude when appropriate.
5. On `ok`: store the answer, confirm aloud (digits are spelled out for phone, PIN, Aadhaar and dates), advance. On `clarify`: speak the follow-up in the user's language and listen again.

## Answer resolution (`client/src/engine/answer.ts`)

```
transcript ─► validateLocally ─┬─ structured type & high confidence ─► use local
                               └─ otherwise, if Claude available ─► /api/validate ─► re-check hard rules ─► use remote
                                                                      (timeout/error ─► use local)
```

The rules engine (`numerals.ts`, `dates.ts`, `transliterate.ts`, `commands.ts`, `validate.ts`) is deterministic and covered by the sanity checks run during development. Claude's result is accepted only if it still satisfies the field's hard constraints (phone/PIN/Aadhaar lengths, required non-empty).

## One-breath answers (`client/src/engine/multi.ts`)

An utterance may answer several fields. Each field is mapped to a canonical meaning (`name`, `father`, `dob`, `mobile`, `pincode`, `income`, ...) from its id, label and type, so the parser works for extracted forms as well as samples. Spoken anchors for each meaning ("mera naam", "pita ka naam", "date of birth", "mobile number", "pin code", "aamdani", and their Devanagari forms) are located in the normalised text; longer anchors win overlaps and each field keeps its first mention. The text between anchors, with filler words stripped from both ends, is validated with the ordinary rules for that field. A bare gender word is assigned to the gender field and removed from name slices. Text before the first anchor is treated as the answer to the current question.

`resolveMultiAnswer` runs this first, then (when Claude is available and the utterance looks multi-field) calls `POST /api/extract-batch` and merges: rules keep confident structured results, Claude fills in free text and anything the anchors missed, and hard constraints are re-checked. The conversation stores all captures, flashes them on the live form, announces what it got, and advances to the next unanswered field.

## Simulate voice (`client/src/engine/simulate.ts`)

For judges without a microphone or an API key. Per field, it generates a clean answer, a messy Hinglish one with filler and spoken digits ("double nine"), a one-breath sentence covering the next unanswered fields, something that needs a second try, and the voice commands. The Talk step feeds the chosen text through `simulate()`, which shows it as live captions with the waveform and then calls the same `handleUtterance` as real speech.

## Civic nudges (`client/src/engine/nudges.ts`)

Pure rules over the current answers: income thresholds (certificate below ₹2.5 lakh on welfare and education forms, scheme limit above), age (guardian signature under 18, senior citizen note at 60+), PIN code postal zone versus the state implied by the address or district (a spoken double-check during the conversation, with "nahi" re-asking the PIN), missing PAN on a bank form (Form 60), caste certificate in the student's own name, and large households on a ration card. Nudges appear in Review, add tick-boxes to the Print checklist, and are printed in the PDF.

## Live form (`client/src/components/FormPreview.tsx`)

During Talk, the form is shown beside the mic: for uploads with bounding boxes the answers are drawn into the real boxes over the photo; for samples a paper-like layout stands in. The current field pulses, captures flash green, and tapping a box jumps the conversation to that field.

## Server (`server/src`)

Three routes, one model (`claude-opus-5-5`), all using `messages.parse` with zod-backed structured outputs and cache-controlled system prompts:

| Route | Input | Output | Effort |
| --- | --- | --- | --- |
| `POST /api/extract` | image or PDF (base64), language | `FormSchema` fragment with questions, hints, aliases, documents, bboxes | high |
| `POST /api/localize` | fields + documents in English, target language | questions, hints, option labels, document names in that language | medium |
| `POST /api/validate` | one field, the question, the transcript, the local attempt | `ok` with value/native, or `clarify` with a spoken message | low |
| `POST /api/extract-batch` | all fields (with answered flags), the current field, the transcript | every field the utterance answers, formatted | low |

Without `ANTHROPIC_API_KEY` every route returns 503 with a plain message, and `/api/health` reports `claude: false` so the client switches to its offline engine. Errors from the SDK are mapped to user-safe messages; refusals return 422.

## PDF (`client/src/export/pdf.ts`)

Two parts, both drawn with pdf-lib in the browser:

1. **Overlay**: if the form was uploaded and fields carry bounding boxes, the original image (or each page of the original PDF) becomes a page and each answer is drawn into its box at the largest size that fits.
2. **Typed copy**: an A4 sheet with every field in block capitals, tick boxes for documents, the declaration, and signature/date lines.

Values are sanitised to WinAnsi before drawing. Native-script rendering is on the roadmap because it needs proper shaping (HarfBuzz) for conjuncts and matras.

## Privacy

The photo is sent to the API only for extraction, and only when a key is configured. Answers, the PDF and the JSON are produced on the device. Nothing is stored server-side.
