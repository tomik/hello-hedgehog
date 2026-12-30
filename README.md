# Hello Hedgehog

Practice French vocabulary with illustrated flashcards and English translations.

[Set up the game](docs/technical.md#run-locally) · [How to play](docs/game.md)

## Try the five included cards

With Node.js 24 installed, open a terminal in the folder containing `cards.mjs`. Import the [starter deck](docs/sample-cards/) once, then start the game.

```sh
node cards.mjs import docs/sample-cards
node cards.mjs serve
```

Open [Hello Hedgehog](http://127.0.0.1:3000/) in your browser. The illustrations and French recordings are included. Press Ctrl+C to stop. Next time, run only `node cards.mjs serve`.
