[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/eagizoku-netizen/makefun-word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/eagizoku-netizen/makefun-word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Wordloom — weave a chain of words

A small, complete, original word game that runs in desktop Chrome with no install and no network. Built for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The twist

The loom gives you a starting word. Every word you weave must **start with the last letter of the word before it** — LOOM ➜ MOON ➜ NEST ➜ TIGER ➜ RIVER… One unbroken chain, 90 seconds, as many words as you can. The longer your chain, the more each new word is worth, so the game is about finding the next link fast, not about hoarding letters.

## How to play

1. **Start weaving** from the how-to-play panel.
2. **Type** letters on your keyboard, or **tap** the letters on screen.
3. **Enter** (or the WEAVE IT button) submits the word. **Backspace** deletes a letter.
4. The next word must start with the big red letter — the last letter of the last woven word.

## Rules

- Words need **3+ letters** and must be real words in the loom's built-in list.
- A word already in the thread cannot be woven again.
- A wrong guess costs nothing — the game tells you why and you try again.

## Scoring

- **10 pts** per letter
- **+5 pts** per link already in the chain
- **+25 pts** for a word of 6+ letters

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome directly — the game is static files under `game/` and needs no network.

## Files

- `game/index.html`, `game/style.css` — the page and its look
- `game/src/main.js` — boot, input, round clock
- `game/src/game.js` — rules, scoring, rendering, panels, sound
- `game/src/words.js` — the built-in word list
- `game/src/shots.js` — the four screenshot scenes (`?shot=howto|play|play2|end`)
- `main.ts` — copies `game/` and `screenshots/` to the output and writes `dossier.json`
- `screenshots/` — four unedited renders of the game (how-to, mid-round ×2, round end)

## License

MIT — see `LICENSE`.
