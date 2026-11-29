// One multi-speaker Gemini TTS request for the in-app conversation, then split at the pauses.
// node dialogue-tts.mjs <model>   (cwd: the video project)
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const REPO = fileURLToPath(new URL("../../", import.meta.url));
process.loadEnvFile(REPO + "server/.env");
const key = process.env.GEMINI_API_KEY;
const model = process.argv[2] ?? "gemini-3.1-flash-tts-preview";

export const TURNS = [
  ["a_q_name", "Arzi", "आपका पूरा नाम बताइए, जैसा आधार कार्ड पर लिखा है।"],
  ["u_breath", "Ramji", "मेरा नाम राम कुमार है, पिता का नाम श्याम कुमार, और date of birth पंद्रह अगस्त उन्नीस सौ पचपन।"],
  ["a_captured", "Arzi", "आपका नाम, पिता का नाम और जन्म तिथि मिल गया। अगला सवाल।"],
  ["a_q_mobile", "Arzi", "आपका मोबाइल नंबर बताइए, दस अंक एक-एक करके।"],
  ["u_nine", "Ramji", "नौ आठ सात छह पाँच चार तीन दो एक।"],
  ["a_clarify", "Arzi", "मुझे नौ अंक सुनाई दिए, लेकिन यहाँ दस अंक चाहिए। कृपया धीरे-धीरे, एक-एक अंक करके दोबारा बोलिए।"],
  ["u_double", "Ramji", "डबल नौ, डबल आठ, डबल सात, डबल छह, डबल पाँच।"],
  ["a_readback_mobile", "Arzi", "ठीक है: नौ नौ, आठ आठ, सात सात, छह छह, पाँच पाँच।"],
  ["a_q_pin", "Arzi", "आपके इलाके का पिन कोड क्या है? छह अंक।"],
  ["u_pin_wrong", "Ramji", "चार शून्य शून्य शून्य शून्य एक।"],
  ["a_readback_pin1", "Arzi", "ठीक है: चार शून्य शून्य शून्य शून्य एक।"],
  ["a_check", "Arzi", "पिन कोड चार शून्य शून्य शून्य शून्य एक महाराष्ट्र का है, लेकिन पते में वाराणसी, उत्तर प्रदेश है। क्या पिन कोड सही है?"],
  ["u_no", "Ramji", "नहीं, गलत है।"],
  ["a_retry", "Arzi", "कोई बात नहीं, इसे फिर से बताइए।"],
  ["u_pin_right", "Ramji", "दो दो एक शून्य शून्य एक।"],
  ["a_readback_pin2", "Arzi", "ठीक है: दो दो एक शून्य शून्य एक।"],
];

if (process.argv[1].endsWith("dialogue-tts.mjs")) {
  const script =
    "Read this conversation aloud. It happens at a government counter in Varanasi. " +
    "Arzi is a kind, patient young woman who speaks clear, unhurried Hindi. " +
    "Ramji is a seventy-year-old man who answers in everyday Hindi with a few English words, a little slowly. " +
    "Leave a clear pause of about one second after every line.\n\n" +
    TURNS.map(([, who, text]) => who + ": " + text).join("\n");

  const t0 = Date.now();
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: script }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              { speaker: "Arzi", voiceConfig: { prebuiltVoiceConfig: { voiceName: "Despina" } } },
              { speaker: "Ramji", voiceConfig: { prebuiltVoiceConfig: { voiceName: "Algenib" } } },
            ],
          },
        },
      },
    }),
    signal: AbortSignal.timeout(300000),
  });
  const j = await res.json();
  if (!res.ok) {
    console.log("FAILED", res.status, j?.error?.message?.slice(0, 300));
    process.exit(1);
  }
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) {
    console.log("no audio", JSON.stringify(j).slice(0, 400));
    process.exit(1);
  }
  const mime = part.inlineData.mimeType;
  const buf = Buffer.from(part.inlineData.data, "base64");
  fs.mkdirSync("assets/voice/app", { recursive: true });
  const raw = "assets/voice/app/dialogue.raw";
  fs.writeFileSync(raw, buf);
  const rate = /rate=(\d+)/.exec(mime)?.[1] ?? "24000";
  const isWav = /wav/.test(mime) || buf.slice(0, 4).toString() === "RIFF";
  const args = isWav ? ["-y", "-loglevel", "error", "-i", raw] : ["-y", "-loglevel", "error", "-f", "s16le", "-ar", rate, "-ac", "1", "-i", raw];
  spawnSync("ffmpeg", [...args, "-ar", "44100", "-ac", "1", "assets/voice/app/dialogue.wav"], { stdio: "inherit" });
  fs.unlinkSync(raw);
  console.log("ok", model, mime, ((Date.now() - t0) / 1000).toFixed(1) + "s request");
}
