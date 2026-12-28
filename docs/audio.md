# Audio and playback

## Human recordings

The reader builds links to [Forvo](https://forvo.com/word/vous_%C3%AAtes/) and opens them only on a click. Check language, word, region, sense and speaker on the destination page. No embedded Forvo API playback, scraping, downloading or concatenation is implemented. Missing evidence must never trigger synthetic speech. Review the [API conditions](https://api.forvo.com/documentation/general-information/) and [plans](https://api.forvo.com/plans-and-pricing/) before integrations.

The developer pronunciation tool checks its local metadata and optionally searches French Wiktionary and Wikimedia Commons. Set PARLEO_WIKIMEDIA_USER_AGENT in the backend to a compliant identity with contact information only after accepting external lookup. See the [user-agent policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy), [French entry](https://fr.wiktionary.org/wiki/jeudi#Prononciation) and [file metadata API](https://www.mediawiki.org/wiki/API:Imageinfo).

Require a matching French form, usable license, provenance and any necessary sense review. Keep contributor, original page, license link, changes, region and playback permission. Prefer France where known and display uncertainty. The default catalog contains metadata rather than an audited collection of playable files. Only use candidates with playback_allowed. Treat needs_review, missing and unavailable separately. Preserve provider expiry and cache rules.

## Local reader and player

New browser profiles default to synthetic speech with Google Chirp 3 HD Aoede (fr-FR). Explicit voice and Forvo choices persist locally per profile. Selecting Forvo never triggers automatic synthesis. The existing consent, quota and recording cache apply to Google playback including archived words.

Thomas on macOS produces local WAV speech. Reader rates are 100, 120 and 145. The listening app requests 120 and supports browser playback rates of 0.75, 0.9 and 1. eSpeak NG runs in a subprocess for reference IPA. Ollama generates Chinese translations locally. Vision OCR accepts PNG or JPEG up to 12 MB and 32 megapixels. When OCR fails, type or paste text.

Saved stories and partial drafts expose a player. A click requests the current line. Thomas prefetches the next line. A failed line can be retried or skipped. Pause interrupts a gap, and generation counters discard stale callbacks. Changing articles releases temporary URLs. Translation is visual only. Test screen locking and background playback on real hardware before relying on them.

## Google Chirp 3 HD

This optional path can incur charges. Review [pricing](https://cloud.google.com/text-to-speech/pricing), [terms](https://cloud.google.com/terms/service-terms) and [authentication](https://docs.cloud.google.com/text-to-speech/docs/authentication). With explicit authorization, enable Cloud Text-to-Speech and provide PARLEO_GOOGLE_PROJECT and PARLEO_GOOGLE_TOKEN in the backend environment. Alternatively, the personal launchers load the project ID from private/voice-project and use the isolated gcloud profile through desktop/voice-env.zsh. Access tokens remain in backend memory for up to five minutes. Configuration detection checks presence only. Never paste tokens into the UI or Git.

Choose fr-FR or fr-CA and Aoede, Charon, Kore or Puck. The first uncached request asks permission to send selected speech for the rest of the Mac calendar day, shared across devices on that profile. Declining leaves cloud access unapproved. Cached requests require no consent or quota. The [synthesis endpoint](https://docs.cloud.google.com/text-to-speech/docs/reference/rest/v1/text/synthesize) receives the French text, locale, voice and audio format. Replays reuse in-memory audio for the active story. Reloading reuses the private WAV archive when the voice and normalized text match. Cancellation or failure does not silently switch voices. IPA remains France French. See the [voice list](https://docs.cloud.google.com/text-to-speech/docs/list-voices-and-types).

## Simulated playback

Run .venv/bin/python playback_demo.py for an offline virtual timeline. POST /v1/playlists takes a retained ready story ID, repeat from 1 to 10, gap_ms from 500 to 5000 and a supported speed. The in-memory API retains up to 100 accepted stories. Sentence indices start at zero and repetitions at one. Durations are simulated estimates. prepare_audio.py separately renders development fixtures into the ignored web/audio directory.

## Local Chirp 3 HD guard

The Google HD meter shows reserved characters, remaining local capacity and the signed-in profile’s recording count. The published Chirp 3 HD free tier is 1 million characters. Desktop and phone share a 500,000-character rolling 32-day limit, rounded conservatively to whole hours. The backend reserves plain text length before each synthesis call. Failed attempts stay counted. Keep private/speech_usage.sqlite3 across restarts and migrations. The display reports local capacity, not Google billing data. Deleting the ledger, changing the system clock, sharing billing with other clients or existing usage can invalidate the margin. Verify eligibility, pricing and prior account usage before configuring both processes and restarting them. Leave credentials unset if zero cost must be guaranteed.

## Saved Google recordings

Successful cloud synthesis now saves the normalized phrase, voice, timestamp and WAV in private/speech_archive.sqlite3 by profile. Replaying a saved clip requires no cloud credentials or reservation. Repeating the same approved input and voice reuses the stored bytes. Removing a recording from the Reader removes the shared copy, without refunding usage. Previous temporary browser URLs cannot be reconstructed from the usage ledger. See [Google audio usage](https://docs.cloud.google.com/text-to-speech/docs/basics).

For empty PCM or a very quiet clip lasting at most 250 ms, a single alphabetic word up to 12 letters gets one retry with an uppercase initial and a final period. Both attempts reserve quota. A second weak result is rejected before caching.

## Interactive pronunciation in Chat

Open a single phrase or a sentence list. Underlined IPA expands an inline guide. Its actions share the existing speech player, slow the same utterance to 0.78× or save a sentence for later dictation in Today on this browser. Opening the guide alone never requests microphone access. Forvo opens on an explicit click and has no slow synthesis control. Playing any clip makes no change to mastery.

The small offline phrase set includes the seven beginner lines about introductions, music and visits. Other lists keep the IPA request explicit per row or in a cancellable sequence. Successful analyses can be reused for duplicate lines within that card. Unrecognized examples use local reference IPA and machine translation. Tips are deliberately narrow. A matching word pair takes precedence over articulation cues. Otherwise the guide offers a listening exercise. Neither a phonetic transcription nor a tip measures a learner's speech.

For the distinction between a normally silent consonant and one that is already pronounced, see the Office québécois de la langue française on [liaison](https://vitrinelinguistique.oqlf.gouv.qc.ca/fiche-gdt/fiche/26559545/liaison), [obligatory contexts](https://vitrinelinguistique.oqlf.gouv.qc.ca/23549/la-prononciation/liaisons/contextes-de-liaisons-obligatoires) and [prohibited contexts](https://vitrinelinguistique.oqlf.gouv.qc.ca/23552/la-prononciation/liaisons/contextes-de-liaisons-interdites). These sources inform the teaching notes. The recordings are synthetic.

## On-device pronunciation practice

In Chat, open **Record & review** from a sentence’s IPA guide. On HTTPS or localhost, load the model once (about 134 MB including WebAssembly) and explicitly start recording. Stop manually or wait 15 seconds. Compare normal or slow reference speech to your own recording, replay a suspect region and repeat. The latest take for each visited line and the previous score are held in memory during practice. Closing practice, switching sections or hiding the page ends capture and clears the session. Reference playback still follows the selected voice’s rules.

An AudioWorklet collects mono samples. An offline audio context resamples to 16 kHz. A dedicated worker runs a quantized French phone recognizer, then browser code aligns the CTC best path to the target IPA. No microphone audio goes to the server, the language model, logs or browser storage. Cache Storage may retain model weights. Only named assets are served behind the account gate.

The percentage measures matching positions among assessable aligned sounds. Insertions count and optional variants are excluded. Low-confidence differences, incomplete boundaries and ambiguous vowels can be marked for listening again. A weak frication cue can flag an uncertain /z/ when other sibilants provide a comparison. Inconclusive takes, including otherwise perfect matches with unresolved sounds, have no percentage. The heuristic depends on the IPA, speaker, surroundings and input device. It cannot reliably distinguish every vowel, measure accent quality or determine mastery. Calibration on real learners is pending.

### Optional local build

Use an isolated checkout. Install build tools outside the application environment. The source is [Cnam-LMSSC’s French phonemizer](https://huggingface.co/Cnam-LMSSC/wav2vec2-french-phonemizer) and the runtime is [ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/v1.23.2/js/web). Review attribution and redistribution requirements before any public rollout.

~~~sh
mkdir -p private/model
python -m venv private/buildenv
private/buildenv/bin/python -m pip install torch==2.8.0 transformers==4.55.4 onnx==1.19.1 onnxruntime==1.23.2 safetensors numpy==2.3.5
npm install --prefix private/ort --ignore-scripts --no-audit --no-fund onnxruntime-web@1.23.2
for asset in config.json vocab.json preprocessor_config.json model.safetensors; do
  curl -fsSL "https://huggingface.co/Cnam-LMSSC/wav2vec2-french-phonemizer/resolve/12cd9dbad43d19ccebfe89041a7aad2df7133230/$asset" -o "private/model/$asset" || exit 1
done
HF_HUB_OFFLINE=1 private/buildenv/bin/python tools/build_speech_model.py private/model private/ort/node_modules/onnxruntime-web private/phones
node tests/phone-score.test.cjs
~~~

For browser reproduction use an isolated, course-enabled checkout with a disposable test server, Playwright and Chrome. Use a synthetic French WAV of “Ils vont chez elle.” shorter than the 2.7 second capture. In a second terminal run the browser test against the disposable server only.

~~~sh
PYTHONPATH=. .venv/bin/python tests/account_server.py
# Second terminal
QA_PORT=18766 EXPECT=match FAKE_VOICE=private/take.wav node tests/voice-practice.browser.cjs
~~~

Repeat with EXPECT=swap for “Ils vont chez Ève.” and EXPECT=weak for the split “Ils vont chez” and “elle” fixture. Synthetic microphone tests check integration only. Real learners and mobile devices require separate validation.
