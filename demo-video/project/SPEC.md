# SPEC: Arzi demo

GOAL:    a judge believes, from real footage, that an elderly Hindi speaker can fill an English form by talking, and remembers "Bolo, arzi taiyaar".
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps.
TIME:    164.0 s x 30 = 4920 frames. Narrated: the voice is the clock. Bed ~100 BPM (Lyria, generated), cuts follow the voice, not the beat.

LOOK (from the reference's grammar + Arzi's brand):
  ground for type scenes: #12100E solid with a dot grid, 2 px dots of #FBF7EF at 6% every 32 px; no gradients, no glow.
  ink on dark #FBF7EF; muted #A79D92; accent saffron #E07A1F (text on dark: #F09A4A), one word per frame, chapter dots, the mark; stamp red #D64535 used once (REJECTED).
  display: Inter 900, hero 168-200 px, tracking -0.04em, line-height 0.95; lines Inter 800 64-72 px, -0.02em; labels Inter 700 24 px, uppercase, +0.14em.
  Hindi: Noto Sans Devanagari 700 (assets/fonts). Wordmark: Fraunces 600 (assets/fonts).
  proof: the product's real UI recorded at 2560 x 1440 (Chrome, 1600 x 900 @1.6x), full-bleed, never tilted, never a dimmed screenshot under a title.
  pills: #12100E at 92%, radius 999, padding 14 x 26, saffron dot 12 px, Inter 700 26 px #FBF7EF; chapter pill top-left at (96, 72) with the number in #A79D92.
  captions: light pill #ECE8E1, radius 18, Inter 700 44 px; spoken word #1A1714, the rest #8A8178; 96 px from the bottom. Dialogue: same pill, Hindi line (Noto Devanagari 700, 38 px) over English (Inter 600 28 px, #6B625A), speaker tag (ARZI in saffron, RAMJI in #4A44A8).

OBJECTS: the pension form photo (real sample in docs/sample-form), the Arzi app (real), the filled PDF (real export), the Arzi mark (client/public/favicon.svg), a rubber REJECTED stamp (red ink, 6 deg, double border).

MOTION:
  enter: words blur 8 px -> 0 with opacity 0 -> 1 in 0.18 s, 0.08 s apart; hero numbers scale 1.06 -> 1 expo.out 0.5 s; pills scale 0.9 -> 1 expo.out 0.35 s.
  exit: blur 0 -> 8 px + opacity -> 0 in 0.18 s (40% of entrance).
  camera: punch-ins on a wrapper, 0.6 s power2.inOut, then hold dead still while the UI acts; 1.0 -> 1.45 typical, 2.0 max.
  stamp: scale 1.6 -> 1, rotate -14 -> -6 deg, 0.22 s power4.out.
  transitions: blur swap (type scenes), object becomes the world (browser card -> full frame), dip cut into chapter cards, punch-in cuts inside footage, colour flood into the end card.

SHOTS (edit seconds):
  0.0-7.2    hook: "A bank account." / "A ration card." / "A pension." land on their words beside the form photo; "each one starts with a form." ; frame 0 already shows title + form.
  7.2-13.3   english: "1 in 10" (accent) + "Indians speak English" ; source line "Census of India, 2011" ; form photo's English labels.
  13.3-19.2  cost: "₹20-200" + "to a middleman, per form (illustrative)" ; REJECTED stamp lands on "back" (13.5 + 4.80).
  19.2-25.4  reveal: mark + "Arzi" wordmark on "Arzi" (19.6 + 0.64), "Bolo. Arzi taiyaar." ; browser card with the landing page grows to full frame at 24.6.
  25.4-34.0  01 PHOTOGRAPH ANY FORM: app 0.4-9.0, the photo drops into the drop zone before upload; pills "14 fields found", "Questions in Hindi", "Read by Gemini".
  34.0-60.3  02 JUST TALK: app 20.2-38.4 at 1x (Arzi asks, Ramji answers three fields in one breath, boxes fill), then app 38.4-44.0 at 0.69x under n06 punched in on the live form; pills "3 answers, one breath", "Hindi + English, mixed".
  60.3-66.8  card: "9 digits?" -> "Arzi asks again."
  66.8-100.4 03 NUMBERS: app 43.9-77.5 (ask, 9 digits, clarify, double nine..., read back); pills "Heard 9 of 10 digits", "Read back, digit by digit".
  100.4-140.2 04 ARZI NOTICES: card "It understands what you mean." ; app 98.2-127.6 (PIN 400001, read back, double-check, "नहीं, गलत है", retry) ; app 133.0-136.4 (221001) ; review nudge app 184.0-187.8 ; pills "400001 -> Maharashtra", "Address -> Varanasi, UP", "Income ₹96,000 -> certificate added".
  140.2-148.4 05 HEAR IT, PRINT IT: review scroll app 188.0-191.2 ; real PDF page 1 punch-in ; page 2 checklist.
  148.4-157.6 no paid service: "No paid service needed." + pills On-device OCR / Rules first / Gemini when available / 8 Indian languages / Open source.
  157.6-164.0 end card: colour flood to saffron, mark carried in, "Arzi", "Bolo. Arzi taiyaar.", github.com/sanjaysaini383/scaler ; hold 2.5 s.

BANNED: dark void with small things floating; glow, particles, orbs; purple/blue gradients; glass cards; everything centred and fading up; titles that drift after landing; three cards in a row; the logo docked in a corner; a title over a dimmed screenshot; tilted 3D UI; invented UI.

QA: 0.0 (thumbnail: title + form), 6.4 ("a form."), 9.0 ("1 in 10"), 18.4 (stamp), 20.4 (mark), 30.0 (fields + pills), 46.9 (boxes filled), 56.0 (punch-in readable), 63.0 (card), 81.0 (clarify + subtitle), 96.0 (read back), 121.0 (double-check pills), 137.5 (income nudge), 144.5 (PDF answers), 153.0 (pills), 161.5 (end card).
