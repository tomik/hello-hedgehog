# Hello Hedgehog

Hello Hedgehog is a browser game for learning vocabulary. You see one flashcard at a time. Each card represents a word or short phrase.

## Home

Choose **Browse** to explore full cards or **Practice** to type answers. The first card appears after you choose a mode. To return from either mode, press **Escape** or select **Home** beside the deck menu. Escape also works while typing. This stops playback and clears any unfinished answer. Your current deck and position are remembered until you reload the page.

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

## Working deck and archive

Your first session starts with the **Working deck**, which holds the vocabulary you’re learning. Use the deck menu above the card to see how many cards are in each deck and switch between them.

When you’ve learned a word or phrase, select the hedgehog in the muted green box at the right end of the row to **Archive** the card. In Browse you can do this immediately. In Practice the button appears after you type the correct answer. The game removes the card from both Browse and Practice in the working deck, updates the counts and advances to the next working card.

You can browse or practice archived cards. Select the hedgehog in the blue box marked ↑ to restore the card to your working deck. If you archive your last working card, use the deck menu to open the archive.

The game remembers which deck each card belongs to across sessions. New vocabulary starts in the working deck. Updating an archived card keeps it in the archive.

## How well do you know each card?

Each card starts with **zero hedgehogs**. The game chooses the practice level automatically for each card. The four hedgehogs at the bottom right show how many levels you’ve completed. Selecting a hedgehog has no effect on your level.

Finish a level to earn one hedgehog and reveal the full card for review. The game saves your progress immediately. For example, if you earn your second hedgehog and close the game, you’ll start at Level 3 the next time you practice that card.

| Hedgehogs earned | Next practice |
| --- | --- |
| 0 | Level 1 · Faint letters and audio |
| 1 | Level 2 · Shuffled letters and audio |
| 2 | Level 3 · Audio without letter hints |
| 3 | Level 4 · Picture and translation only |
| 4 | All levels complete. Keep practicing at Level 4 or archive the card. |

You can correct mistakes and still earn the hedgehog. Browsing, skipping, archiving and restoring a card preserve its progress.

Hover over an icon or focus it with the keyboard. A tooltip points to that icon and describes its clues or its archive action.

## Card order

The game shuffles each deck independently when you open or reload the page. Browse and Practice share that order, so switching modes keeps you on the same card. **Next card** visits every card in the selected deck once before repeating the sequence. **Previous** takes you back through the same sequence.

Press **←** for the previous card or **→** for the next, even while typing. Leaving an unfinished card clears the partial answer and preserves earned hedgehogs.

## 1. Browsing

The full card appears and the game plays the word or phrase aloud. Use the speaker beside the word to hear it again. Each example has its own speaker button. If the browser blocks automatic playback, press the speaker button to start it.

## 2. Practicing

The goal is to recall and type the word or phrase. Speaking practice is planned for a later version.

Choose **Practice again** to repeat the current card without moving through the deck. During typing, this clears your answer and restarts the same level. After a correct answer, it starts the next level you’ve earned. Once you have four hedgehogs, it repeats Level 4.

### Rules for all levels

- Every card starts with its image and translation. Your level for this card determines which other clues you get.
- Each character has a box. The purple outline marks the next box. A correct character appears in green and the outline moves forward.
- An incorrect character never appears. The current box stays highlighted so you can try again immediately. Backspace removes the last accepted character.
- Type spaces where you see ␣. Punctuation counts. Uppercase and lowercase letters match, and either a straight or curly apostrophe works.
- When you finish the word or phrase, the game shows the full card as in Browse and plays its pronunciation. Press Enter to continue. You can also skip a card using the navigation buttons.

### Clues at each level

**Level 1** — You hear the pronunciation and see the word or phrase in faint letters inside the boxes. As you type, each correct letter turns green.

**Level 2** — You hear the pronunciation and see a row of boxes above the answer. The game shuffles each group of letters between spaces and hyphens separately. Spaces (␣) and hyphens stay visible in both rows. Type them when their boxes are highlighted. Typing a correct letter clears one matching box in the current group. Backspace restores it.

**Level 3** — You hear the pronunciation. The boxes give you the length and spacing of the answer, with no letter hints.

**Level 4** — You recall the word or phrase from the image and translation. The boxes show the length and spacing. You hear the pronunciation only after completing the answer.

### Accents

You can switch between two spelling modes at any level.

- **Strict accents** is the default. Type every accent exactly as it appears in French.
- **Simple** also accepts the plain letter. For example, typing e for é fills the box with é. A different accent, such as è, still counts as a mistake.

The answer and shuffled boxes always use the original French spelling. The browser remembers your accent setting when local storage is available.
