# Review: Arzi demo (164 s, 1920 x 1080, 30 fps)

## Creative calls

- Built storyline A ("One form, one breath") in the grammar of the reference the person gave (ReliefMesh demo by SmartShift): dark dotted type scenes with one accent, numbered chapter pills, callout pills over punched-in real UI, word-by-word captions in a light pill, narrated, logo bookends. Coral became Arzi's saffron.
- Not built: B "Ramji's morning" (needs staged live action) and C "The number lands" (loses the in-app Hindi conversation). See STORYLINES.md.
- The proof is one real end-to-end take of the app: Gemini reads a photographed pension form, Arzi asks in Hindi, Ramji answers three fields in one breath, misses a digit and is asked again, gives a PIN from the wrong state and is double-checked, and the answers land on the original form. The applicant's voice and Arzi's voice are Gemini TTS; the app's behaviour, screens and PDF are real.
- Hindi dialogue carries bilingual subtitles (Hindi as the app shows it, English below) so judges who do not read Hindi can follow.

## What was measured, and what was only looked at

- `hyperframes check`: passes, 0 errors. Kept on purpose: 5 `nested_media_start_basis_ambiguous` warnings (video start times inside scenes are scene-local, as intended).
- Snapshots: beat sheets, seam strips, phone sheet, and targeted frames at 18.45, 20.4, 47.95, 56, 96.6, 121.6, 137.9, 146.9, 153.6, 161.6 s were all looked at.
- Sync: screen capture lags the app by ~0.3 s (measured from the first caption letter: logged 24.19 s, visible 24.5 s); every dialogue clip is offset by that. Voice clips never overlap (checked programmatically).
- Captions: a frame check of the first render caught two pills stacked at a swap (146.8 s). 54 of 64 caption groups overlapped the next by up to 0.2 s; they now cut on one frame, and `tools/build.mjs` stops if any overlap is left. Re-rendered after the fix.
- Audio: levels and loudness measured on the render with `hyperframes audio`; nobody listened to it. The Hindi clips were verified by transcribing each one back, not by ear.

## Weakest shot, and what I would change with more time

- The live-form punch-ins (1.9x on a 2560 px recording) are slightly soft; a 2x device-scale recording would be crisper.
- The talk chapter's second half plays the footage at 0.69x under the narration; a fresh take with a longer pause would avoid the slow-down.
- The music bed is generated and was never heard; check its feel before submitting.
