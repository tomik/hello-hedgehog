# Hello Hedgehog technical reference

The Node.js server and the command-line tools share a local SQLite database. See [Game description](game.md) for the flashcards and practice rules.

## Run locally

### First time playing

Install [Node.js 24](https://nodejs.org/en/download) and use a modern browser. No npm install or separate SQLite installation is needed.

1. If you received the **Hello Hedgehog demo ZIP**, extract it completely. The demo includes a starter deck. If you downloaded the source from GitHub instead, follow [Get the source and a deck](#get-the-source-and-a-deck) below first.
2. Open Terminal or PowerShell in the extracted folder containing `cards.mjs`. Run these commands. The first should print a version beginning with `v24.`.

   ```sh
   node --version
   node cards.mjs serve
   ```

3. Leave the terminal running and open [Hello Hedgehog](http://127.0.0.1:3000/) in your browser. Choose **Browse** or **Practice**. See [How to play](game.md) for the controls and leveling rules.
4. Press Ctrl+C in the terminal to stop. To play again, run `node cards.mjs serve` in the same folder. Your progress stays in `data/cards.sqlite`.

### Get the source and a deck

Open [Hello Hedgehog on GitHub](https://github.com/tomik/hello-hedgehog/tree/master). Choose **Code → Download ZIP** and extract it, or use Git.

```sh
git clone --branch master https://github.com/tomik/hello-hedgehog.git
cd hello-hedgehog
```

With Node.js 24, import the five [included sample cards](sample-cards/) once from the repository root. This creates the local database with illustrations and French recordings. No extra download is needed.

```sh
node cards.mjs import docs/sample-cards
```

Expect `Imported 5`. Continue with [First time playing](#first-time-playing). The directory importer reads `card.json` in each immediate, non-hidden subdirectory. You can also [update a single card](build-sample-cards-instruction.md#update-one-card) or [add your own cards](#add-cards).

### Troubleshooting

- **No cards yet** — Run `node cards.mjs import docs/sample-cards` and refresh the page. A first run without a deck creates an empty database. Queuing phrases alone does not make playable cards.
- **Command not found** — Reopen the terminal after installing Node.js. If the error mentions `cards.mjs`, check that the terminal is in the folder containing that file.
- **Port already in use** — On macOS or Linux run `PORT=3001 node cards.mjs serve`. In PowerShell run `$env:PORT=3001; node cards.mjs serve`. Open [port 3001](http://127.0.0.1:3001/).
- **No sound** — Click the speaker button. The original five cards include recordings. For cards without recordings, check that a French voice is available on your device.

## Server and decks

The server binds to `127.0.0.1` and serves the browser app at `/`. The browser loads `GET /decks` on page load. It returns `working` and `archive` arrays of complete cards in database row order, including their media. `GET /cards` returns the working array alone.

`PUT /archive` accepts a JSON object with the exact `word` key and a boolean `archived` flag. Use `true` to archive and `false` to restore. Archiving a working card requires four completed levels. Earlier attempts return 409. Repeating a request is safe. The server returns 204 on success and 404 for missing or pending words.

## Card progress

SQLite keeps completed levels in `card_progress` and the first consecutive pass toward the next level in `practice_wins`. Missing rows mean zero. Existing levels stay earned. Legacy counts of two are read as one pass. The second consecutive success increments the level and clears partial progress in one transaction. All browsers using this database share progress.

`GET /decks` returns progress entries with `word`, `completed` and `wins`. The client practices level `Math.min(completed + 1, 4)`. After four levels, further practice skips progress writes.

On success or as soon as the mistake limit breaks a streak, `PUT /completions` takes the exact `word`, `level` (1–4), prior `wins` (0–1) and reported `mistakes`. The client and server allow one error per seven Unicode letter graphemes, rounded down. Exceeding the allowance clears partial progress for that level. Invalid counts return 400. Only the expected step earns credit. Duplicate submissions return the current `completed` and `wins` without extra credit. Skipping ahead returns 409. Reload other tabs to see changes.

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

The server creates the SQLite `archive` table on startup. It stores the keys of learned cards. Existing and newly imported words start in the working deck. Reimporting a card with the same key preserves its deck. Membership is shared by everyone using the same database. Reload other open tabs to see changes.

SQLite stores pending phrases, completed cards and copies of their media in data/cards.sqlite. Set CARDS_DIR to select a different database directory for all commands. Keep personal source media and imports under data/ or outside Git. Stop the server before copying the database for backup. GitHub does not back up this data.

The `cards` table stores a pending phrase with a null `content` value. On import, the CLI reads the media files and embeds them as data URLs in the card JSON stored in `content`. The database is self-contained after import.

## Translation Circle

The browser builds each question from the working array already loaded by the app. It estimates grammatical categories from the French spelling, English translation and usage note. When there are too few similar options, it widens the pool. It checks normalized English alternatives separated by slashes or semicolons for overlap. This cannot identify all synonyms. Scores stay in memory and require no new storage.
