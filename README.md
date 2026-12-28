# Game Night

Party games for the TV. The TV shows the game; everyone scans a code and plays from their phone.

| Game | File |
| --- | --- |
| Know It or Lose It (from Shawn Huber's skill) | `src/games/1-know.js` |
| Clue Board: pick a square, buzz in | `src/games/2-clue.js` |
| Top Answers: guess the most popular answers | `src/games/3-top.js` |
| Fastest Finger: multiple choice against the clock | `src/games/4-fast.js` |
| Big Bluff: write a fake, spot the truth | `src/games/5-bluff.js` |
| Worst Answer Wins (adults only): fill in the blank, a judge picks | `src/games/6-worst.js` |
| Porch Light Panic: raccoons and gnomes chase through a hedge maze | `src/games/7-hedge.js` |

## How it fits together

- The TV page runs the game (`src/engine.js`). Phones only draw the buttons the TV sends them (`src/phone.js`),
  so a new game never needs phone code.
- `api/room.js` passes notes between them through Redis. `src/net.js` is the page's side of that.
- A game with `live: true` also opens a direct link from each phone to the TV (WebRTC, in `src/net.js`), so steering skips
  the server. If a phone can't make that link, its presses go through `api/room.js` as usual. The game gets them in `steer`.
- Porch Light Panic's maze, movement and computer players are in `src/hedge-world.js`, with no drawing, so
  `test/hedge.test.js` can play whole games.
- `src/swipe.js` turns a finger's path into up, right, down or left.
- `android-tv/` is the Google TV app: a full-screen shell around `/tv`. Site changes reach it with no app update.

## Try it on one phone

Open the site and choose "Play on just this phone" (or go to `/#solo`). The TV is the top half and your controller is
the bottom half, with two computer players so every game can start. A `live` game fills the phone instead, and swaps between
the action and the buttons. It runs entirely on the phone, without Redis.
The computer players (`src/solo.js`) press the same buttons a phone gets, so a new game works there with no extra code
unless it has a text box; add what they should type to `TYPED`.

## Add questions, cards or a category

Edit or add files in `content/`. Worst Answer Wins keeps its cards in `worst-answer.js` and its two-blank, story and
finale rounds in `worst-rounds.js`. For a new trivia category, add a file to `content/bank/`:

```js
const CATS={space:'Space'};
// [category, grade, question, answer, optional note]
const Q=[["space",3,"Which planet is known for its rings?","Saturn"]];
```

Grade is when most people learn it: 0 is kindergarten, 13 is beyond school. The build stops on repeats and mistakes.

## Add a game

Add a file to `src/games/` that calls `game(id, {...})` with `start`, `act` (a phone did something), `tv` (what the
big screen shows) and `pad` (what one phone shows). `4-fast.js` is the shortest one to copy.

## Vercel

1. Import this repo. `vercel.json` has the settings.
2. Storage: add an Upstash Redis database and connect it. Phones can't join without it.
3. Add the domain `gamenight.brandonshields.com`, which the TV app opens. To use another, change `startUrl` in
   `android-tv/app/build.gradle.kts`.
4. Redeploy.

## Google TV app

The "Google TV app" workflow builds a debug APK to try on a TV. For Google Play, add the secrets `TV_KEYSTORE_BASE64`,
`TV_KEYSTORE_PASSWORD`, `TV_KEY_ALIAS` and `TV_KEY_PASSWORD` and it also builds a signed bundle.

## Run it locally

`npm run build && npm run dev`, then `/tv` in one window and `/` in others. `npm test` checks the phone link and the
hedge maze.
