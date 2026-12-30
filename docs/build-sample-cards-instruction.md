# Build the five original Hello Hedgehog cards

Give an agent with local file and terminal access this prompt.

> Follow this guide in a fresh Hello Hedgehog checkout. Build the original five-card French-to-English starter deck. Preserve the supplied current content and recordings. Start the game, verify the five cards and report the local URL and any missing assets. Keep all generated data out of Git.

## Import the included deck

The [sample directory](sample-cards/) contains five uncompressed card folders. Each holds a one-entry JSON array in `card.json`, an illustration in `image.svg` and three French recordings in `term.m4a`, `example-1.m4a` and `example-2.m4a`. No external files or separate database are required.

From a fresh checkout, use Node.js 24 in the folder containing `cards.mjs`. Leave `CARDS_DIR` unset to use the default local database. Use a separate checkout for testing if you already have cards.

```sh
node cards.mjs import docs/sample-cards
node cards.mjs pending
node cards.mjs serve
```

Expect `Imported 5` and no pending words. Leave the server running and open [Hello Hedgehog](http://127.0.0.1:3000/). Use [these troubleshooting steps](technical.md#troubleshooting) if the port is busy.

## Original five cards

| Target | English meaning | Illustration | Teaching point |
| --- | --- | --- | --- |
| [le croissant](sample-cards/croissant/) | the croissant | Golden pastry on a plate with Paris rooftops behind it | Masculine article and ordering at a bakery |
| [la montagne](sample-cards/montagne/) | the mountain | Snow-capped mountain above rolling green hills | Going to the mountains |
| [le café](sample-cards/cafe/) | the coffee | Steaming coffee in a blue cup on a saucer | The drink and the place share a name |
| [la lune](sample-cards/lune/) | the moon | Bright moon above hills in a starry night sky | Feminine article and the full moon |
| [il fait beau](sample-cards/beau/) | the weather is nice | Sunny seaside with a small sailboat and warm sand | Weather expressions with *faire* |

## Update one card

Edit only the relevant folder. Follow the [card format](technical.md#card-format) and [illustration style](agents.md#sample-cards-and-illustration-style). Paths in the JSON are relative to the project root. If you change a French sentence, update its translation and matching recording. Reimport that card and refresh the browser.

```sh
node cards.mjs import docs/sample-cards/croissant/card.json
```

The importer copies media into SQLite, so edits take effect after reimport. Keeping the same `word` preserves progress. Changing it creates a new entry and leaves the original in place. Keep personal cards in `data/`.

## Verify the result

- Before practicing, check that `GET /decks` returns the five intended working cards, an empty archive and no progress. Avoid printing the embedded media.
- In Browse, inspect each image, meaning, note and both translations. Play the target and both examples. Report any playback or pronunciation checks you could not perform.
- In Practice, check the typing boxes and **Reveal Card**. Use a disposable copy for tests that earn progress. Leave the handoff deck at Level 1 with no stars.
- Run `git status --short` and confirm no local database or learner data is staged. Stop the server with Ctrl+C when finished testing, or leave it running if requested.
