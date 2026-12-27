# Język

Learn French (the target language) using English (the source language). The browser shows one illustrated word or short phrase at a time.

## Run locally

Use Node.js 24 from the repository root. No package installation is needed. Run `node cards.mjs serve` and open [the game](http://127.0.0.1:3000). Stop it with Ctrl+C. Set PORT to use another port. A fresh clone starts empty because all card content is private.

On a Mac with the ChatGPT desktop app, if node is missing from your terminal, you can use `"/Applications/ChatGPT.app/Contents/Resources/node" cards.mjs serve` when that executable is installed.

## Play

Browse shows the illustration, French term, English meaning, translated examples and a usage note. The term plays automatically when permitted. Press the speaker button if the browser blocks it. Each example has its own replay button. Navigate with Previous and Next card or the arrow keys outside the typing field and difficulty menu. The deck wraps around.

Practice always shows the illustration and English meaning. Choose a level and type the French answer.

| Level | Help before completion |
| --- | --- |
| Beginner | Hear the answer and copy it. Correct letters turn green. |
| Lower intermediate | Hear the answer. Each correct letter removes one matching tile from the shuffled letters. Type spaces too. |
| Intermediate | Hear the answer without seeing the letters. |
| Advanced | Recall the answer from the picture and meaning alone. |

Type into the purple outlined box. Beginner shows faint letter hints. Press space for ␣. Correct letters appear in green. Incorrect letters are discarded immediately, so retry without pressing Backspace. Backspace removes the last accepted letter. Spaces and punctuation count in both accent modes.

Use the accent menu at any difficulty. **Strict accents** (default) requires the correct diacritics. **Simple** also accepts plain letters such as e for é or c for ç. A different accent still counts as a mistake. The green letters and shuffled tiles always use the original French spelling. Changing modes preserves accepted letters in their French spelling. The browser remembers the setting when local storage is available.

Capitalization and straight versus curly apostrophes are flexible. A correct answer reveals the full card and plays the term. Press Enter on the focused Next card button to continue. Navigation can skip a card. Position and results are not saved.

## Add cards

1. Run `node cards.mjs add "PHRASE ONE" "PHRASE TWO"` with the actual French text in quotes. Run `node cards.mjs pending` to see which entries need preparation. Adding an existing phrase preserves its content.
2. Ask the project agent to prepare the pending cards or create data/deck.json yourself. The CLI queues text and imports prepared material. It does not generate translations or media automatically.
3. Run `node cards.mjs import data/deck.json` and reload the page. Import updates matching words and keeps unrelated cards. Only complete cards appear.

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

Include one to three examples. Images may be PNG, JPEG, WebP or SVG. Audio may be MP3, M4A or WAV. Omit an audio field to request French browser speech. Voice availability and quality vary. Use reviewed recordings for reliable pronunciation.

## Storage

SQLite stores pending phrases, completed cards and copies of their media in data/cards.sqlite. Set CARDS_DIR to select a different database directory for all commands. Keep source media and imports under data/ or outside Git. Stop the server before copying the database for backup. GitHub does not back up this data.

The server listens on the local machine and loads the entire deck into the browser. For larger decks, serve media on demand. For shared accounts and synchronization, migrate to a hosted database such as PostgreSQL, separate users’ progress from card content and put media in private object storage.
