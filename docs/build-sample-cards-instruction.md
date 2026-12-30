# Build the five original Hello Hedgehog cards

Give an agent with local file and terminal access this prompt.

> Follow this guide in a fresh Hello Hedgehog checkout. Build the original five-card French-to-English starter deck. Preserve the supplied current content and recordings. Start the game, verify the five cards and report the local URL and any missing assets. Keep all generated data out of Git.

## Choose the source

Use the latest sample pack supplied by the owner, or the five matching entries from an authorized current deck. The repository alone has no recordings or card database. If exact reproduction matters and neither source is available, ask for the pack. The reconstruction option below produces new examples and media.

Use Node.js 24 from the folder containing `cards.mjs`. Read [the setup and card format](technical.md) and [the illustration guide](agents.md#sample-cards-and-illustration-style). Use a fresh checkout with no existing database and no custom `CARDS_DIR`. Keep the source database separate. Never overwrite an existing deck or copy a learner’s progress into the sample.

## Import the supplied pack

1. Extract `Hello-Hedgehog-Original-Five.zip` into the repository root. Check that `data/sample/deck.json` exists alongside its local images and audio files.
2. Run the following commands. The first queues the five entries. The import fills them with the complete card data.

```sh
node cards.mjs add "le croissant" "la montagne" "le café" "la lune" "il fait beau"
node cards.mjs import data/sample/deck.json
node cards.mjs pending
node cards.mjs serve
```

Expect `Imported 5` and no pending words. Leave the server running and open [Hello Hedgehog](http://127.0.0.1:3000/). Use [these troubleshooting steps](technical.md#troubleshooting) if the port is busy.

## Prepare a pack from a current deck

Use a read-only connection to the source SQLite database. Select only `cards.content` for the five exact keys in the add command. Parse the JSON and retain the target spelling, English translation, note and both bilingual examples in order. Decode each embedded image and each French audio data URL to its own file under `data/sample/`. Use the correct extension for the media type, including `.svg` for SVG and `.m4a` for MP4 audio. Replace each data URL in the exported JSON with its file path relative to the project root. Write the five objects as one UTF-8 array in `data/sample/deck.json`.

Check that all five keys are present and unique. Package only that JSON, five illustrations and fifteen audio clips, preserving the `data/sample/` paths. Exclude the source database, other vocabulary, archives and progress. Follow the import steps in a separate checkout.

## Reconstruct an example deck without a pack

Use this option when equivalent new cards are acceptable. Queue the same five entries with the add command. Create the files under `data/sample/` using the [JSON schema](technical.md#card-format). Use the following scene and language cues.

| Target | English meaning | Illustration | Teaching point |
| --- | --- | --- | --- |
| le croissant | the croissant | Golden pastry on a plate with Paris rooftops behind it | Masculine article and ordering at a bakery |
| la montagne | the mountain | Snow-capped mountain above rolling green hills | Going to the mountains |
| le café | the coffee | Steaming coffee in a blue cup on a saucer | The drink and the place share a name |
| la lune | the moon | Bright moon above hills in a starry night sky | Feminine article and the full moon |
| il fait beau | the weather is nice | Sunny seaside with a small sailboat and warm sand | Weather expressions with *faire* |

Write two natural, short French sentences per card and translate each into English. Add one useful English note. Follow the [graphic style](agents.md#sample-cards-and-illustration-style). Supply a separate French pronunciation clip for the exact target including its article, and one for each complete French example. Check each clip against its text. If recordings cannot be made, omit the corresponding `audio` fields and report that playback depends on the browser’s French voice. Never invent file paths. Run the import, pending and serve commands above.

## Verify the result

- Before practicing, check that `GET /decks` returns the five intended working cards, an empty archive and no progress. Avoid printing the embedded media.
- In Browse, inspect each image, meaning, note and both translations. Play the target and both examples. Report any playback or pronunciation checks you could not perform.
- In Practice, check the typing boxes and **Reveal Card**. Use a disposable copy for tests that earn progress. Leave the handoff deck at Level 1 with no stars.
- Run `git status --short` and confirm no deck files are tracked. Stop the server with Ctrl+C when finished testing, or leave it running if requested.
