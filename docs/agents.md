# Working on Hello Hedgehog

- Read this file, game.md and technical.md before changing the game.
- Start each new feature on its own Git branch from the latest agreed baseline. Keep testing and refinements there. Never push or merge into master or another integration branch until the owner explicitly agrees after testing.
- Keep documentation in docs. Track future tasks in todo.md. Keep game.md current with the player experience and agreed rules. Update technical.md for server setup, storage, card formats and import instructions.
- Keep all vocabulary, source files, generated media, databases, screenshots and exports under ignored data/ or outside the checkout. Never commit actual deck content, including in tests or documentation. Check staged files before committing.
- When given French phrases, queue them with the CLI. Prepare an illustrated card for each with an accurate English meaning, one to three complete French examples and English translations, a useful note and pronunciation for the term and examples. Flag ambiguous meanings and unverified pronunciation. Import locally and check the pending queue.
- Use Node 24. Run `node --test`. Test Browse and each difficulty in a browser, including audio replay, silent Advanced prompts, correcting mistakes, repeated letters, accents and mobile layout. Use a temporary CARDS_DIR for destructive test scenarios.

## Sample cards and illustration style

For a fresh build, follow [Build the five sample cards](build-sample-cards-instruction.md). Use the supplied current card data and artwork whenever available. Keep the deck and its assets local.

For new illustrations, aim for a small illustrated travel poster. Make the meaning clear at a glance. Use one dominant subject, a recognizable silhouette and two or three layers of scenery. Draw broad, clean geometric shapes with rounded details, restrained outlines, soft gradients and a faint paper grain. Keep backgrounds quiet. Use warm cream and golden light against sky blue, deep teal or indigo, with coral accents. Adapt the palette to the scene and time of day.

Use a full-bleed composition with a 480 × 530 reference canvas. Keep identifying details near the horizontal center and around the middle to lower middle vertically. The mobile layout crops the image into a wide strip. Check both desktop and phone crops. Leave out lettering, labels, watermarks and interface elements. The hedgehog belongs to the game controls and need not appear in the illustration.
