# Working on Hello Hedgehog

- Read this file, game.md and technical.md before changing the game.
- Start each new feature on its own Git branch from the latest agreed baseline. Keep testing and refinements there. Never push or merge into master or another integration branch until the owner explicitly agrees after testing.
- After pushing an approved merge, fetch from origin and confirm that `origin/master` contains the latest commits of the temporary branch both locally and on GitHub. Delete the merged temporary branch locally and on GitHub where it exists. Keep branches with unmerged work.
- Keep documentation in docs. Keep game.md current with the player experience and agreed rules. Update technical.md for server setup, storage, card formats and import instructions.
- Keep all vocabulary, source files, generated media, databases, screenshots and exports under ignored data/ or outside the checkout. Never commit actual deck content, including in tests or documentation. Check staged files before committing.
- When given French phrases, queue them with the CLI. Prepare an illustrated card for each with an accurate English meaning, one to three complete French examples and English translations, a useful note and pronunciation for the term and examples. Flag ambiguous meanings and unverified pronunciation. Import locally and check the pending queue.
- Use Node 24. Run `node --test`. Test Browse and each difficulty in a browser, including audio replay, silent Advanced prompts, correcting mistakes, repeated letters, accents and mobile layout. Use a temporary CARDS_DIR for destructive test scenarios.
