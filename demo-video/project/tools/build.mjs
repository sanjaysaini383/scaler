// Generates index.html (scene hosts + every audio clip) and compositions/captions.html
// (narration word captions + bilingual dialogue subtitles) from the voice data.
// Run from the project root: node tools/build.mjs
import fs from "node:fs";

const TOTAL = 164.0;
const narr = JSON.parse(fs.readFileSync("audio/narration-meta.json", "utf8")).voices;
const closing = JSON.parse(fs.readFileSync("audio/closing-meta.json", "utf8")).voices;
const voices = Object.fromEntries([...narr, ...closing].map((v) => [v.id, v]));
const segs = Object.fromEntries(JSON.parse(fs.readFileSync("assets/voice/app/segments.json", "utf8")).map((s) => [s.id, s]));

// ---- scenes (edit seconds) ------------------------------------------------
const SCENES = [
  ["hook", 0.0, 7.2],
  ["english", 7.2, 13.3],
  ["cost", 13.3, 19.2],
  ["reveal", 19.2, 25.4],
  ["photo", 25.4, 34.0],
  ["talk", 34.0, 60.3],
  ["numcard", 60.3, 66.8],
  ["numbers", 66.8, 100.4],
  ["notice", 100.4, 140.2],
  ["print", 140.2, 148.4],
  ["tech", 148.4, 157.6],
  ["endcard", 157.6, 164.0],
];

// ---- narration: script text (captions show these words) and start times ----
const NARRATION = [
  ["n01", 0.3, "A bank account. A ration card. A pension. In India, each one starts with a form."],
  ["n02", 7.4, "Only one in ten Indians speaks English. Almost every form is printed in it."],
  ["n03", 13.5, "So people pay a cyber café to fill it in, and one wrong date sends it back."],
  ["n04", 19.6, "This is Arzi. You speak in your own language, and the form fills itself."],
  ["n05", 25.8, "Photograph any form. Arzi reads every field, and turns each label into a question a person would ask."],
  ["n06", 52.42, "One breath, three answers. Hindi, English, and numbers in words, each written exactly where the form wants it."],
  ["n07", 60.6, "Numbers are never guessed. Miss a digit, and Arzi asks again, then reads it back."],
  ["n08", 100.6, "It also understands what your answers mean."],
  ["n09", 133.2, "A PIN code from the wrong state gets a polite double-check. A low income adds the income certificate to your list."],
  ["n10", 140.4, "At the end, Arzi reads it all back, and prints your answers on the original form, with a checklist of what to carry."],
  ["n11", 148.6, "And it needs no paid service. Photos can be read right on the device, and every answer is checked by rules first."],
  ["n12", 158.0, "Arzi. Bolo, arzi taiyaar."],
];

// ---- in-app dialogue: clip, start (from the app event log), speaker, Hindi as shown in the app, English ----
// Screen capture reaches the encoder ~0.3 s after the page renders, so each line is placed 0.3 s after its logged time.
const LAG = 0.3;
const DIALOGUE = [
  ["a_q_name", 34.46, "ARZI", "आपका पूरा नाम क्या है?", "What is your full name?"],
  ["u_breath", 37.99, "RAMJI", "मेरा नाम राम कुमार है, पिता का नाम श्याम कुमार, और date of birth पंद्रह अगस्त उन्नीस सौ पचपन", "My name is Ram Kumar, father's name Shyam Kumar, and date of birth 15 August 1955."],
  ["a_captured", 47.74, "ARZI", "आपका नाम, पिता का नाम और जन्म तिथि मिल गया। अगला सवाल।", "Got your name, father's name and date of birth. Next question."],
  ["a_q_mobile", 66.98, "ARZI", "आपका 10 अंकों का मोबाइल नंबर क्या है?", "What is your 10-digit mobile number?"],
  ["u_nine", 71.65, "RAMJI", "नौ आठ सात छह पाँच चार तीन दो एक", "Nine, eight, seven, six, five, four, three, two, one."],
  ["a_clarify", 80.01, "ARZI", "मुझे 9 अंक सुनाई दिए, लेकिन यहाँ 10 अंक चाहिए। कृपया धीरे-धीरे, एक-एक अंक करके दोबारा बोलिए।", "I heard 9 digits, but this needs 10. Please say it again, one digit at a time."],
  ["u_double", 88.13, "RAMJI", "डबल नौ, डबल आठ, डबल सात, डबल छह, डबल पाँच", "Double nine, double eight, double seven, double six, double five."],
  ["a_readback_mobile", 94.89, "ARZI", "ठीक है: 9 9 8 8 7 7 6 6 5 5", "Okay: 99887 76655."],
  ["a_q_pin", 103.89, "ARZI", "आपके क्षेत्र का 6 अंकों का पिन कोड क्या है?", "What is your area's 6-digit PIN code?"],
  ["u_pin_wrong", 109.23, "RAMJI", "चार शून्य शून्य शून्य शून्य एक", "Four, zero, zero, zero, zero, one."],
  ["a_readback_pin1", 114.55, "ARZI", "ठीक है: 4 0 0 0 0 1", "Okay: 400001."],
  ["a_check", 119.96, "ARZI", "पिन कोड 400001 महाराष्ट्र का है, लेकिन पते में Varanasi (उत्तर प्रदेश) है। क्या पिन कोड सही है?", "PIN 400001 is in Maharashtra, but your address says Varanasi, Uttar Pradesh. Is the PIN right?"],
  ["u_no", 129.19, "RAMJI", "नहीं, गलत है", "No, it's wrong."],
  ["a_retry", 130.87, "ARZI", "कोई बात नहीं, इसे फिर से बताइए।", "No problem, tell me again."],
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r2 = (n) => Math.round(n * 100) / 100;

// ---- words for captions: script words matched to transcript timings by position ----
function wordTimes(id, text, start) {
  const words = text.split(/\s+/);
  let tw = voices[id].words.map((w) => ({ ...w }));
  // The transcriber split "Arzi" into "R" "Z" once; merge single letters back.
  for (let i = 0; i < tw.length - 1; i++) {
    if (tw.length <= words.length) break;
    if (/^[A-Z]\.?$/.test(tw[i].text) && /^[A-Z]\.?$/.test(tw[i + 1].text)) {
      tw[i] = { text: tw[i].text + tw[i + 1].text, start: tw[i].start, end: tw[i + 1].end };
      tw.splice(i + 1, 1);
    }
  }
  const dur = voices[id].duration_s;
  return words.map((w, i) => {
    const t = tw[i] ?? { start: (tw.at(-1)?.end ?? 0) + 0.15 * (i - tw.length + 1), end: Math.min(dur, (tw.at(-1)?.end ?? 0) + 0.15 * (i - tw.length + 2) + 0.2) };
    return { text: w, start: r2(start + t.start), end: r2(start + Math.max(t.end, t.start + 0.12)) };
  });
}

// Group 3-5 words; break at sentence ends and pauses of 150 ms or more.
function groups(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const endSentence = /[.?!]$/.test(w.text);
    const pause = next ? next.start - w.end >= 0.15 : true;
    const longEnough = cur.length >= 3;
    if (!next || cur.length >= 5 || (endSentence && cur.length >= 2) || (pause && longEnough) || (/,$/.test(w.text) && cur.length >= 3)) {
      out.push(cur);
      cur = [];
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

// ---- captions composition ---------------------------------------------------
let capHtml = "";
let capJs = "";
let gi = 0;
const caps = [];
for (const [id, start, text] of NARRATION) {
  for (const g of groups(wordTimes(id, text, start))) {
    const gid = "cg" + gi++;
    caps.push({
      fn: "group", gid, s: r2(g[0].start - 0.08), e: r2(g.at(-1).end + 0.12),
      extra: `[${g.map((w) => w.start).join(", ")}]`,
      html: `      <div id="${gid}" class="cap"><span class="pillc">${g.map((w, j) => `<span id="${gid}w${j}" class="cw">${esc(w.text)}</span>`).join(" ")}</span></div>\n`,
    });
  }
}
for (const [id, logged, who, hi, en] of DIALOGUE) {
  const start = logged + LAG;
  const gid = "dg" + gi++;
  caps.push({
    fn: "sub", gid, s: r2(start - 0.05), e: r2(start + segs[id].duration + 0.15), extra: "null",
    html: `      <div id="${gid}" class="cap"><span class="pillc dlg"><em class="${who === "ARZI" ? "arzi" : "ramji"}">${who === "ARZI" ? "ARZI" : "RAMJI"}</em><span class="hi">${esc(hi)}</span><span class="en">${esc(en)}</span></span></div>\n`,
  });
}
// One pill on screen at a time: when the next caption arrives before this one
// has faded, this one cuts out on that frame and the next cuts in, no crossfade.
caps.sort((a, b) => a.s - b.s);
caps.forEach((c, i) => {
  const next = caps[i + 1];
  if (next && next.s < c.e + 0.06) {
    c.e = next.s;
    c.cutOut = true;
    next.cutIn = true;
  }
});
let overlaps = 0;
caps.forEach((c, i) => {
  if (caps[i + 1] && caps[i + 1].s < c.e) overlaps++;
  capHtml += c.html;
  capJs += `      ${c.fn}("#${c.gid}", ${c.s}, ${c.e}, ${c.extra}, ${!!c.cutIn}, ${!!c.cutOut});\n`;
});
if (overlaps) throw new Error(overlaps + " caption overlaps left");

const captions = `<template>
  <style>
    @font-face { font-family: "Noto Sans Devanagari"; src: url("assets/fonts/noto-sans-devanagari.woff2") format("woff2"); font-weight: 100 900; }
    #root { position: absolute; inset: 0; pointer-events: none; font-family: Inter, sans-serif; }
    .cap { position: absolute; left: 0; bottom: 78px; width: 1920px; text-align: center; opacity: 0; visibility: hidden; }
    .pillc { display: inline-block; max-width: 1480px; padding: 14px 30px 16px; border-radius: 18px; background: #ece8e1; box-shadow: 0 14px 40px -18px rgba(0, 0, 0, 0.55); font-weight: 700; font-size: 44px; line-height: 1.2; letter-spacing: -0.01em; color: #8a8178; }
    .cw.on { color: #1a1714; }
    .dlg { padding: 14px 34px 16px; text-align: left; }
    .dlg em { display: block; font-style: normal; font-weight: 700; font-size: 22px; letter-spacing: 0.14em; margin-bottom: 4px; }
    .dlg em.arzi { color: #9c4f0b; }
    .dlg em.ramji { color: #4a44a8; }
    .dlg .hi { display: block; font-family: "Noto Sans Devanagari", Inter, sans-serif; font-weight: 700; font-size: 36px; line-height: 1.35; color: #1a1714; }
    .dlg .en { display: block; margin-top: 4px; font-weight: 600; font-size: 26px; line-height: 1.3; color: #6b625a; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080" data-layout-allow-caption-zone>
${capHtml}  </div>
  <script>
    (() => {
      const tl = gsap.timeline({ paused: true });
      // One group on screen at a time; each word darkens as it is spoken.
      // cutIn / cutOut: a caption that directly follows (or is followed by)
      // another swaps on one frame instead of fading, so pills never stack.
      const show = (sel, s, e, cutIn, cutOut, fadeIn, fadeOut) => {
        tl.set(sel, { visibility: "visible" }, s);
        if (cutIn) tl.fromTo(sel, { opacity: 1, y: 0 }, { opacity: 1, y: 0, duration: 0.01 }, s);
        else tl.fromTo(sel, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: fadeIn, ease: "power2.out" }, s);
        if (!cutOut) tl.to(sel, { opacity: 0, duration: fadeOut, ease: "power2.in" }, e - fadeOut);
        tl.set(sel, { opacity: 0, visibility: "hidden" }, e);
      };
      const group = (sel, s, e, starts, cutIn, cutOut) => {
        show(sel, s, e, cutIn, cutOut, 0.12, 0.1);
        starts.forEach((t, j) => tl.set(sel + "w" + j, { color: "#1a1714" }, t));
      };
      const sub = (sel, s, e, _starts, cutIn, cutOut) => show(sel, s, e, cutIn, cutOut, 0.14, 0.12);
${capJs}      window.__timelines["captions"] = tl;
    })();
  </script>
</template>
`;
fs.writeFileSync("compositions/captions.html", captions);

// ---- music: low under the pain, opens at the reveal, ducks under dialogue ----
const bedPoints = [
  [0, 0.09], [18.9, 0.09], [19.5, 0.26], [20.4, 0.14], [34.0, 0.14], [34.4, 0.06], [52.35, 0.06], [52.6, 0.13],
  [66.75, 0.13], [67.1, 0.06], [100.5, 0.06], [100.75, 0.13], [103.8, 0.13], [104.1, 0.06], [133.05, 0.06], [133.3, 0.13],
  [157.4, 0.13], [158.2, 0.25], [162.6, 0.25], [164.0, 0.0],
].map(([t, v]) => ({ t, v }));

// ---- sound effects: each with a cause on screen ----
const SFX_LEN = { whoosh: 0.6, pop: 0.7, click: 0.4, riser: 10.03 };
const SFX = [
  ["sfx-stamp", "whoosh", 18.31, 0.55],
  ["sfx-riser", "riser", 10.22, 0.32],
  ["sfx-card", "whoosh", 24.42, 0.3],
  ["sfx-drop", "click", 27.42, 0.5],
  ["sfx-pop1", "pop", 29.0, 0.32],
  ["sfx-pop2", "pop", 47.4, 0.3],
  ["sfx-dip1", "whoosh", 60.25, 0.26],
  ["sfx-pop3", "pop", 62.7, 0.28],
  ["sfx-pop4", "pop", 80.3, 0.3],
  ["sfx-dip2", "whoosh", 100.35, 0.24],
  ["sfx-pop5", "pop", 121.6, 0.32],
  ["sfx-pop6", "pop", 137.1, 0.3],
  ["sfx-dip3", "whoosh", 148.35, 0.22],
];

let hosts = "";
SCENES.forEach(([id, s, e], i) => {
  hosts += `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${s}" data-duration="${r2(e - s)}" data-track-index="${i % 2}" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index: ${i + 1}"></div>\n`;
});
hosts += `      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="3" data-track-kind="captions" data-width="1920" data-height="1080" style="z-index: 50"></div>\n`;

let audio = "";
for (const [id, start] of NARRATION) {
  const v = voices[id];
  audio += `      <audio id="vo-${id}" class="clip" src="${v.path.replace(/\\/g, "/")}" data-start="${start}" data-duration="${r2(v.duration_s)}" data-track-index="4" data-volume="1" data-audio-group="voiceover"></audio>\n`;
}
for (const [id, logged] of DIALOGUE) {
  const start = r2(logged + LAG);
  audio += `      <audio id="app-${id.replace(/_/g, "-")}" class="clip" src="assets/voice/app/${id}.wav" data-start="${start}" data-duration="${r2(segs[id].duration)}" data-track-index="5" data-volume="0.95" data-audio-group="dialogue"></audio>\n`;
}
audio += `      <audio id="bgm" class="clip" src="assets/bgm/bed.wav" data-start="0" data-duration="${TOTAL}" data-track-index="6" data-volume="1" data-audio-group="music" data-fade-out="1.2" data-automation='${JSON.stringify({ version: 1, lanes: [{ target: "volume", points: bedPoints }] })}'></audio>\n`;
for (const [id, file, start, vol] of SFX) {
  audio += `      <audio id="${id}" class="clip" src="assets/sfx/${file}.mp3" data-start="${start}" data-duration="${SFX_LEN[file]}" data-track-index="${file === "riser" ? 8 : 7}" data-volume="${vol}" data-audio-group="sfx"></audio>\n`;
}

const index = `<!doctype html>
<html
  lang="en"
  data-composition-variables='[
    {"id":"color-ground","type":"color","label":"Background","default":"#12100e"},
    {"id":"color-ink","type":"color","label":"Text","default":"#fbf7ef"},
    {"id":"color-accent","type":"color","label":"Accent","default":"#e07a1f"}
  ]'
>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Arzi · demo</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --color-ground: #12100e; --color-ink: #fbf7ef; --color-accent: #e07a1f; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: var(--color-ground); }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
      #root-ground { position: absolute; inset: 0; background: var(--color-ground); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
      <div id="root-ground"></div>
${hosts}${audio}    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync("index.html", index);
console.log("wrote index.html (" + SCENES.length + " scenes, " + (NARRATION.length + DIALOGUE.length) + " voice clips) and captions (" + gi + " groups)");
