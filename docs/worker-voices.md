# Worker voices (`GOOGLE_VOICES` in the live english4me Worker)

The Worker's code lives only in Cloudflare (Workers & Pages → english4me). To
change a voice: read the live script, edit the `GOOGLE_VOICES` map, upload it
again (same method as the school routes, see `docs/worker-school-patch.js`).

## Current map (14.12.2026): Chirp 3 HD, British

The parent listened to samples and chose these. Chirp 3 HD takes no pitch, so
`handleTts` sends `pitch` only when the voice has one, and uses `voice.lang`
(`en-GB`) for the language code.

| Key | Voice | Rate |
|---|---|---|
| male (adult) | en-GB-Chirp3-HD-Orus | 1.0 |
| female (adult) | en-GB-Chirp3-HD-Kore | 1.0 |
| teen-male | en-GB-Chirp3-HD-Puck | 1.0 |
| teen-female | en-GB-Chirp3-HD-Zephyr | 1.0 |
| bobo | en-GB-Chirp3-HD-Puck | 1.08 |
| fizz | en-GB-Chirp3-HD-Leda | 0.97 |
| sushi | en-GB-Chirp3-HD-Zephyr | 1.06 |
| maki | en-GB-Chirp3-HD-Aoede | 1.0 |
| otto | en-GB-Chirp3-HD-Achird | 0.95 |
| rex | en-GB-Chirp3-HD-Fenrir | 1.08 |
| spike | en-GB-Chirp3-HD-Charon | 1.0 |

`s-orus` is a leftover sample key; harmless.

## Previous map (rollback): Neural2, American, pitched up

Replaced because the large pitch shifts (+5 to +7 semitones) made the mascots
sound robotic.

```js
const GOOGLE_VOICES = {
  male: { name: "en-US-Neural2-J", pitch: 0, rate: 1.0 },
  female: { name: "en-US-Neural2-C", pitch: 0, rate: 1.0 },
  "teen-male": { name: "en-US-Neural2-D", pitch: 2.5, rate: 1.04 },
  "teen-female": { name: "en-US-Neural2-E", pitch: 2.5, rate: 1.04 },
  bobo: { name: "en-US-Neural2-F", pitch: 7.0, rate: 1.12 },
  fizz: { name: "en-US-Neural2-G", pitch: 3.0, rate: 0.96 },
  sushi: { name: "en-US-Neural2-H", pitch: 6.0, rate: 1.18 },
  maki: { name: "en-US-Neural2-E", pitch: 5.0, rate: 1.06 },
  otto: { name: "en-US-Neural2-A", pitch: 1.5, rate: 0.93 },
  rex: { name: "en-US-Neural2-I", pitch: 6.5, rate: 1.16 },
  spike: { name: "en-US-Neural2-D", pitch: 4.5, rate: 0.98 },
};
```

Synthesized audio is cached in KV per (voice, rate, text), so changing a voice
re-synthesizes each line once. The monthly cap (`TTS_MONTHLY_CHAR_CAP`, 900,000
characters) still applies; above it the app falls back to the device voice.
