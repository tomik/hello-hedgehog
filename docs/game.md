# Hello Hedgehog

Hello Hedgehog is a browser game for learning vocabulary. You see one flashcard at a time. Each card represents a word or short phrase.

## Languages

- **Target language** is the language you want to learn. In this version it is French.
- **Source language** is the language you already know. In this version it is English.

## What each card contains

- **Word or phrase** in the target language.
- **Image** that illustrates its meaning.
- **Translation** in the source language.
- **Examples and explanation** with one to three complete, meaningful sentences, their translations and a note about usage.
- **Pronunciation** of the word or phrase.
- **Example audio** for each sentence in the target language.

## Card order

The game shuffles the deck each time you open or reload the page. Browse and Practice share that order, so switching modes keeps you on the same card. **Next card** visits every card once before repeating the sequence. **Previous** takes you back through the same sequence.

## 1. Browsing

The full card appears and the game plays the word or phrase aloud. Use the speaker beside the word to hear it again. Each example has its own speaker button. If the browser blocks automatic playback, press the speaker button to start it.

## 2. Practicing

The goal is to recall and type the word or phrase. Speaking practice is planned for a later version.

### Rules for all levels

- Every card starts with its image and translation. The difficulty level determines which other clues you get.
- Each character has a box. The purple outline marks the next box. A correct character appears in green and the outline moves forward.
- An incorrect character never appears. The current box stays highlighted so you can try again immediately. Backspace removes the last accepted character.
- Type spaces where you see ␣. Punctuation counts. Uppercase and lowercase letters match, and either a straight or curly apostrophe works.
- When you finish the word or phrase, the game shows the full card as in Browse and plays its pronunciation. Press Enter to continue. You can also skip a card using the navigation buttons.

### Difficulty levels

**Beginner** — You hear the pronunciation and see the word or phrase in faint letters inside the boxes. As you type, each correct letter turns green.

**Lower intermediate** — You hear the pronunciation and see a row of boxes above the answer. The game shuffles each group of letters between spaces and hyphens separately. Spaces (␣) and hyphens stay visible in both rows. Type them when their boxes are highlighted. Typing a correct letter clears one matching box in the current group. Backspace restores it.

**Intermediate** — You hear the pronunciation. The boxes give you the length and spacing of the answer, with no letter hints.

**Advanced** — You recall the word or phrase from the image and translation. The boxes show the length and spacing. You hear the pronunciation only after completing the answer.

### Accents

You can switch between two spelling modes at any difficulty.

- **Strict accents** is the default. Type every accent exactly as it appears in French.
- **Simple** also accepts the plain letter. For example, typing e for é fills the box with é. A different accent, such as è, still counts as a mistake.

The answer and shuffled boxes always use the original French spelling. The browser remembers your accent setting when local storage is available.

## Pronunciation lab (experiment)

The [local lab](http://127.0.0.1:3001/) runs separately from the deck. Pick a French card or enter a short phrase in the selected language. Listen to the reference, then press **Record** and **Stop** or choose an audio clip. Replay your attempt to compare it with the reference.

Each attempt gets two scores. **Original** counts exact sound matches. **Combined** also considers alternative sounds the model found likely and gives partial credit for phonetically similar sounds. It can score lower when the model is uncertain about a correct sound.

The colored bar follows the combined score through the recording. Green marks close matches, red marks differences, amber marks extra sounds and gray marks unscored time. Select a point to play from there. Missing sounds appear below the comparison because they have no recorded time.

A legitimate accent, a poor recording or a recognition error can affect both scores. Use it to compare attempts while testing. The lab has no pass threshold and awards no card completions.
