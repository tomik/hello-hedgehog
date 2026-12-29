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

The server binds to `127.0.0.1` and serves the browser app at `/`. The browser loads `GET /decks` on page load. It returns `working` and `archive` arrays of complete cards in database row order, including their media. `GET /cards` returns the working array alone.

`PUT /archive` accepts a JSON object with the exact `word` key and a boolean `archived` flag. Use `true` to archive and `false` to restore. Repeating a request is safe. The server returns 204 on success and 404 for missing or pending words.

## Learner profiles and levels

The server creates a default profile called **Learner 1**. The browser remembers the selected name in local storage. Profiles are local to the database and share deck membership. Anyone with access to the game can select any profile.

`GET /decks` includes the `learners` name list and `levels` records. Send JSON to `PUT /learners` with a trimmed `learner` name of 1–40 characters. Send `learner`, the exact card key `word` and an integer `level` from 1 to 4 to `PUT /levels`. Both writes return 204 on success.

SQLite stores each level under the pair of learner name and word. Missing pairs default to Level 1. Reimporting the same word preserves its levels. Reload other open tabs to see changes.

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

SQLite stores pending phrases, completed cards and copies of their media in data/cards.sqlite. Set CARDS_DIR to select a different database directory for all commands. Keep source media and imports under data/ or outside Git. Stop the server before copying the database for backup. GitHub does not back up this data.

The `cards` table stores a pending phrase with a null `content` value. On import, the CLI reads the media files and embeds them as data URLs in the card JSON stored in `content`. The database is self-contained after import.
