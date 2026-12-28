# Hello Hedgehog technical reference

The Node.js server and the command-line tools share a local SQLite database. See [Game description](game.md) for the flashcards and practice rules.

## Run locally

Clone [tomik/hello-hedgehog](https://github.com/tomik/hello-hedgehog) if you need a new checkout.

```sh
git clone https://github.com/tomik/hello-hedgehog.git
cd hello-hedgehog
```

Use Node.js 24 from the repository root. No package installation is needed. Run `node cards.mjs serve` and open [the game](http://127.0.0.1:3000). Stop it with Ctrl+C. Set PORT to use another port. A fresh clone starts empty because all card content is private.

On a Mac with the ChatGPT desktop app, if node is missing from your terminal, you can use `"/Applications/ChatGPT.app/Contents/Resources/node" cards.mjs serve` when that executable is installed.

The server binds to `127.0.0.1` and serves the browser app at `/`. The `/cards` endpoint returns a JSON array of completed cards in database row order, including their media. The browser fetches the whole deck on page load.

## Add cards

1. Run `node cards.mjs add "PHRASE ONE" "PHRASE TWO"` with the actual French text in quotes. Run `node cards.mjs pending` to see which entries need preparation. Adding an existing phrase preserves its content.
2. Ask the project agent to prepare the pending cards or create data/deck.json yourself. The CLI queues text and imports prepared material. It does not generate translations or media automatically.
3. Run `node cards.mjs import data/deck.json` and reload the page. Import updates matching words and keeps unrelated cards. Only complete cards appear.

## Card format

The `word` field is a single French word or short phrase. Keep accents, punctuation and spaces within the phrase. The CLI trims surrounding whitespace and normalizes Unicode to NFC. SQLite uses this normalized spelling as the card key and distinguishes upper and lower case.

Use a JSON array with this structure. Replace the placeholders and supply local media paths relative to the project root.

```json
[
  {
    "word": "FRENCH TERM",
    "translation": "ENGLISH MEANING",
    "image": "data/image.jpg",
    "audio": "data/term.mp3",
    "note": "USAGE NOTE",
    "examples": [
      {"fr": "FRENCH SENTENCE", "en": "ENGLISH SENTENCE", "audio": "data/example.mp3"}
    ]
  }
]
```

The required text fields are `word`, `translation`, `image` and `note`. Include one to three examples, each with a French sentence (`fr`) and its English translation (`en`). Images may be PNG, JPEG, WebP or SVG. Audio may be MP3, M4A or WAV. Each `audio` path is optional. When a recording is missing, the browser requests French speech synthesis (`fr-FR`) for that word or sentence. Voice availability and quality vary. Use reviewed recordings for reliable pronunciation.

## Storage

SQLite stores pending phrases, completed cards and copies of their media in data/cards.sqlite. Set CARDS_DIR to select a different database directory for all commands. Keep source media and imports under data/ or outside Git. Stop the server before copying the database for backup. GitHub does not back up this data.

The `cards` table stores a pending phrase with a null `content` value. On import, the CLI reads the media files and embeds them as data URLs in the card JSON stored in `content`. The database is self-contained after import.

## Local pronunciation lab

The optional lab runs in a separate Python process. From the project root on Apple silicon with Python 3.9, run the setup once with internet access, then start the server.

```sh
sh speech/setup.sh
data/speech-env/bin/python speech/server.py
```

Open [the lab](http://127.0.0.1:3001/). Set `LAB_PORT` to change the port. The lab reads completed French cards from the same SQLite file as the game. With an empty deck use custom phrases. Choose a language before entering text. The initial choices are French, British English, German, Spanish, Italian and Polish. Quality varies with the language and speaker.

Setup installs Python dependencies and downloads the [multilingual Wav2Vec2 checkpoint](https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft) (Apache 2.0, about 1.26 GB) into ignored data directories. [eSpeak NG](https://github.com/espeak-ng/espeak-ng) (GPL 3 or later) supplies expected sounds and synthetic reference audio when a card recording is unavailable. Review redistribution terms before packaging the engine.

The browser decodes a recording to mono 16 kHz PCM and sends it to the loopback server. The server processes it in memory. The browser keeps the latest clip for playback until the user replaces it, changes the prompt or leaves. No remote speech service is involved.

The recognizer decodes speech without seeing the prompt. After collapsing repeating CTC labels and removing blanks, the lab aligns the detected events with the expected sounds twice. Each insertion and deletion costs one. Both scores use 100 × (1 − total edit cost / longer sequence length).

- **Original** charges one for a substitution.
- **Combined** charges one minus the probability-weighted similarity to the expected sound. For each detected sound, the engine averages the per-frame softmax over sound labels in that CTC run, excluding special tokens. Exact IPA matches receive full similarity. Distinct sounds in the same syllabicity class receive 0.75 raised to the number of differing PanPhon features, with a minimum exponent of one. Other pairs, including unknown unequal symbols, receive zero. The decay is an experimental choice. These model probabilities are uncalibrated.

The bar interpolates partial credit between approximate detection times. Validate results across speakers and languages before setting thresholds. Rerun setup when upgrading the original lab to install the PanPhon 0.22.2 IPA table. Only its CSV data is used.

Run `data/speech-env/bin/python -m unittest discover -s speech` for alignment and scoring tests. Compare recordings of the intended phrase with omitted sounds, unrelated speech, silence and multiple accents. Keep test audio under `data/`.
