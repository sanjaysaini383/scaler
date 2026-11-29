# Arzi demo video

The 2:44 submission demo, made with [HyperFrames](https://hyperframes.heygen.com) (HTML rendered to video). Everything on screen is the real product; nothing is mocked.

```
project/            the editable film: index.html mounts one scene per file in compositions/
  compositions/     hook, english, cost, reveal, photo, talk, numcard, numbers, notice, print, tech, endcard, captions
  tools/build.mjs   writes index.html (scene hosts, every audio clip, music ducking) and captions.html from the voice data
  SPEC.md           the shot list with timings, look and motion rules
  STORYLINES.md     the storyline that was built and the two that were not
  REVIEW.md         what was checked, what was only measured, and known weak spots
tools/              how the footage, voices and PDF stills were made
```

Open it in HyperFrames Studio (`npx hyperframes preview` inside `project/`) to scrub and edit; `npx hyperframes render -o renders/arzi-demo.mp4 --quality delivery --video-frame-format png` renders it.

## How it was made

1. **Footage.** `tools/record-demo.mjs` drives the real app in headless Chrome (1600 x 900 at 1.6x, so 2560 x 1440) and streams it to ffmpeg at a constant 30 fps. The app runs with `?fakemic=1`: scripted speech travels the real listening pipeline, Arzi "speaks" on a fixed clock, and every speak/hear event is logged with a timestamp. A first take captures every Gemini response; the final take replays them so the footage is deterministic, with each speaking state lasting exactly as long as its voice clip.
2. **Voices.** Narration: Gemini TTS (`gemini-3.8-flash-tts`, voice Sulafat, Indian English) through the media-use audio engine, with word timings for captions. In-app dialogue: one two-speaker Gemini TTS request (`tools/dialogue-tts.mjs`; Arzi = Despina, Ramji = Algenib), split per line by aligning Gemini's own timing estimates to detected pauses, and checked by transcribing every clip back. Questions whose wording came from Gemini's form reading were voiced separately (`tools/line-tts.mjs`) so the voice says exactly what the screen shows.
3. **Sync.** Each dialogue clip is placed at its logged event time plus 0.3 s, the measured screen-capture latency.
4. **Music.** A 175 s instrumental bed from Google Lyria RealTime (warm santoor-like strings, hand-drum pulse, ~100 BPM), ducked under every voice.
5. **The PDF.** `tools/build-pdf.mts` runs the app's own PDF builder on the take's form and answers; `tools/render-pdf.mjs` rasterises it with pdf.js.

The footage (`project/assets/footage/*.mp4`), the music bed and renders are not committed (size). Re-record with the tools above, or ask for the files.
