// The screenshot scenes behind ?shot=howto|play|play2|end. Each one plays the real rules
// forward from a fresh game with a fixed opening word, submitting real words through
// submitWord, so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { createGame, showEnd, showHowTo, startRound, submitWord } from './game.js';

const PLAY_WORDS = ['MOON', 'NEST', 'TIGER', 'RIVER'];
const PLAY2_WORDS = [
  'MOON', 'NEST', 'TIGER', 'RIVER', 'ROSE', 'EAGLE', 'ELEPHANT', 'TOWER',
  'RABBIT', 'TABLE', 'EARTH', 'HONEY', 'YARN', 'NIGHT', 'TREE',
];

/** Stage `name` on a fresh game and return it, ready to render. */
export function stageShot(name, seed) {
  const game = createGame(seed);
  // Every shot opens on the same word the how-to panel uses as its example,
  // so the panel, the thread and the prompt all agree.
  game.startWord = 'LOOM';
  game.chain = ['LOOM'];
  game.used = new Set(['loom']);
  game.longest = 'LOOM';
  game.feedback = { kind: 'info', text: 'The loom starts with LOOM. Weave a word starting with M.' };
  if (name === 'howto') {
    game.screen = 'title';
    showHowTo(game, () => {});
    return game;
  }
  startRound(game);
  if (name === 'play') {
    for (const word of PLAY_WORDS) submitWord(game, word);
    game.typed = 'ROSE';
    game.timeLeft = 62;
    return game;
  }
  for (const word of PLAY2_WORDS) submitWord(game, word);
  if (name === 'end') {
    game.timeLeft = 0;
    game.screen = 'end';
    showEnd(game, () => {});
    return game;
  }
  // play2: a long chain late in the round, mid-word.
  game.typed = 'EASY';
  game.timeLeft = 31;
  return game;
}
