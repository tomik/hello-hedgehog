# Feature decisions

## Agreed in the initial specification

| Feature | Motivation |
| --- | --- |
| Browser game with one card at a time | Focus attention on one word or short expression. |
| French target and English source first | Start with one language pair and a clear translation direction. |
| Picture, pronunciation, translation, explanation and one to three translated examples with audio | Connect meaning, spelling, sound and use in context. |
| Browse with automatic pronunciation and replay | Let learners listen repeatedly at their own pace. |
| Typed practice with immediate letter feedback and a full card after success | Encourage active recall and reinforce correct spelling. |
| Four levels from copying through shuffled letters and listening to unaided recall from picture and translation | Gradually remove spelling and sound cues. |
| Highlighted letter boxes, faint Beginner hints and immediate rejection of mistakes | Show where to type and allow another attempt without deleting an incorrect letter. |
| Strict and Simple accent modes at every level | Practice precise spelling or type on a keyboard without French accents while seeing the correct spelling. |
| Command-line vocabulary intake with content outside Git | Let the owner supply personal material independently of software releases. |
| Feature branches and owner approval before master | Leave room for testing and refinement before integration. |

Speaking practice is planned for later. The first version focuses on typing.

## Prototype choices for review

SQLite keeps the first installation local and portable. A pending queue lets the owner supply just a term while keeping incomplete cards out of play. Optional recordings allow consistent audio across devices. The prototype accepts capitalization and apostrophe variants with strict accents selected by default. Navigation permits skipping and repeats the deck. These choices remain open for testing.
