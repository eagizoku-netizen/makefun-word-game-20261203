// Wordloom: weave a chain of words. Each woven word must start with the last letter of
// the word before it. Score: 10 per letter, +5 per link already in the chain, +25 for a
// word of 6+ letters. One 90-second round; the chain, the score and the clock are always
// on screen, and every guess answers at once with its points or its reason.
import { START_WORDS, WORD_SET } from './words.js';

export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const LONG_WORD = 6;

/** Small deterministic picker so a seed always opens the same round. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed) {
  const rand = mulberry32(seed);
  const start = START_WORDS[Math.floor(rand() * START_WORDS.length)];
  return {
    screen: 'title', // title | play | end
    seed,
    startWord: start,
    chain: [start],
    used: new Set([start.toLowerCase()]),
    typed: '',
    score: 0,
    bestChain: 0,
    longest: start,
    timeLeft: ROUND_SECONDS,
    feedback: { kind: 'info', text: `The loom starts with ${start}. Weave a word starting with ${start.slice(-1)}.` },
    recent: [],
    soundOn: true,
    best: { score: 0, chain: 0 },
  };
}

/** The letter the next word must start with. */
export function needLetter(game) {
  return game.chain[game.chain.length - 1].slice(-1).toUpperCase();
}

/** Check a typed word. Returns {ok, points, reason} without changing the game. */
export function judgeWord(game, raw) {
  const word = raw.trim().toLowerCase();
  if (word.length < MIN_WORD) return { ok: false, reason: `Too short — words need ${MIN_WORD}+ letters.` };
  if (word[0] !== needLetter(game).toLowerCase()) {
    return { ok: false, reason: `It must start with ${needLetter(game)} — the last letter of ${game.chain[game.chain.length - 1]}.` };
  }
  if (game.used.has(word)) return { ok: false, reason: `"${word.toUpperCase()}" is already in the thread.` };
  if (!WORD_SET.has(word)) return { ok: false, reason: `"${word.toUpperCase()}" is not in the loom's word list.` };
  const chainBonus = (game.chain.length - 1) * 5;
  const longBonus = word.length >= LONG_WORD ? 25 : 0;
  const points = word.length * 10 + chainBonus + longBonus;
  return { ok: true, points, chainBonus, longBonus };
}

/** Weave a word into the thread. Returns the judgement; the game changes only on success. */
export function submitWord(game, raw) {
  const result = judgeWord(game, raw);
  const word = raw.trim().toUpperCase();
  if (!result.ok) {
    game.feedback = { kind: 'bad', text: `✗ ${result.reason}` };
    game.recent.unshift({ word, ok: false, text: result.reason });
    game.recent = game.recent.slice(0, 3);
    return result;
  }
  game.chain.push(word);
  game.used.add(word.toLowerCase());
  game.score += result.points;
  game.bestChain = Math.max(game.bestChain, game.chain.length - 1);
  if (word.length > game.longest.length) game.longest = word;
  const bits = [`${word.length} letters × 10`];
  if (result.chainBonus > 0) bits.push(`chain +${result.chainBonus}`);
  if (result.longBonus > 0) bits.push(`long word +${result.longBonus}`);
  game.feedback = { kind: 'good', text: `✓ ${word} woven! +${result.points} pts (${bits.join(' · ')})` };
  game.recent.unshift({ word, ok: true, text: `+${result.points} pts` });
  game.recent = game.recent.slice(0, 3);
  game.typed = '';
  return result;
}

/** One tick of the round clock. Returns true when time runs out. */
export function tick(game, seconds) {
  if (game.screen !== 'play') return false;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft === 0) {
    game.screen = 'end';
    return true;
  }
  return false;
}

export function startRound(game) {
  game.chain = [game.startWord];
  game.used = new Set([game.startWord.toLowerCase()]);
  game.typed = '';
  game.score = 0;
  game.bestChain = 0;
  game.longest = game.startWord;
  game.timeLeft = ROUND_SECONDS;
  game.feedback = { kind: 'info', text: `The loom starts with ${game.startWord}. Weave a word starting with ${game.startWord.slice(-1)}.` };
  game.recent = [];
  game.screen = 'play';
}

export function readBest() {
  try {
    return {
      score: Number.parseInt(window.localStorage.getItem('wordloom-best-score') ?? '0', 10) || 0,
      chain: Number.parseInt(window.localStorage.getItem('wordloom-best-chain') ?? '0', 10) || 0,
    };
  } catch {
    return { score: 0, chain: 0 };
  }
}

export function saveBest(game) {
  const best = readBest();
  const next = {
    score: Math.max(best.score, game.score),
    chain: Math.max(best.chain, game.bestChain),
  };
  try {
    window.localStorage.setItem('wordloom-best-score', String(next.score));
    window.localStorage.setItem('wordloom-best-chain', String(next.chain));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
  game.best = next;
  return next;
}

// ---- sound: two short self-made blips, no audio files ----
let audio = null;
export function blip(game, good) {
  if (!game.soundOn) return;
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(good ? 660 : 220, now);
    osc.frequency.linearRampToValueAtTime(good ? 880 : 180, now + 0.09);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Audio can be unavailable: the game plays on silently.
  }
}

// ---- rendering: the DOM is the screen; render() paints the whole state ----
const $ = (id) => document.getElementById(id);

export function buildKeyboard(onKey) {
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const board = $('keyboard');
  board.innerHTML = '';
  for (const row of rows) {
    const div = document.createElement('div');
    div.className = 'kb-row';
    for (const letter of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'kb-key';
      key.textContent = letter;
      key.dataset.letter = letter;
      key.addEventListener('click', () => onKey(letter));
      div.appendChild(key);
    }
    board.appendChild(div);
  }
}

export function render(game) {
  $('score').textContent = String(game.score);
  $('chain').textContent = `×${game.chain.length - 1}`;
  $('words').textContent = String(game.chain.length - 1);
  $('timer-text').textContent = String(Math.ceil(game.timeLeft));
  const fill = $('timer-fill');
  fill.style.width = `${(game.timeLeft / ROUND_SECONDS) * 100}%`;
  fill.classList.toggle('low', game.timeLeft <= 15);
  $('best-score').textContent = String(game.best.score);
  $('best-chain').textContent = `×${game.best.chain}`;
  $('need-letter').textContent = needLetter(game);

  // The woven thread: words joined by thread links, last letter of each word in red.
  const thread = $('thread');
  thread.innerHTML = '';
  if (game.chain.length === 1) {
    const empty = document.createElement('span');
    empty.className = 'thread-empty';
    empty.textContent = 'Your thread starts here — weave the first word below.';
    thread.appendChild(empty);
  }
  game.chain.forEach((word, i) => {
    if (i > 0) {
      const link = document.createElement('span');
      link.className = 'thread-link';
      link.textContent = '➜';
      thread.appendChild(link);
    }
    const span = document.createElement('span');
    span.className = `thread-word${i === game.chain.length - 1 && i > 0 ? ' latest' : ''}`;
    const head = document.createTextNode(word.slice(0, -1));
    const tail = document.createElement('span');
    tail.className = 'tail';
    tail.textContent = word.slice(-1);
    span.appendChild(head);
    span.appendChild(tail);
    thread.appendChild(span);
  });

  // The word being typed, as tiles.
  const typed = $('typed');
  typed.innerHTML = '';
  if (game.typed === '') {
    const hint = document.createElement('span');
    hint.className = 'typed-hint';
    hint.textContent = `Type a word starting with ${needLetter(game)}… or tap the letters below.`;
    typed.appendChild(hint);
  } else {
    for (const letter of game.typed) {
      const tile = document.createElement('span');
      tile.className = 'typed-tile';
      // A first letter that cannot start the next word shows red at once,
      // before the player spends a submit on it.
      if (letter === game.typed[0] && letter !== needLetter(game)) tile.classList.add('wrong-start');
      tile.textContent = letter;
      typed.appendChild(tile);
    }
    const caret = document.createElement('span');
    caret.className = 'typed-caret';
    typed.appendChild(caret);
  }

  const feedback = $('feedback');
  feedback.className = game.feedback.kind;
  feedback.textContent = game.feedback.text;

  const recent = $('recent');
  recent.innerHTML = '';
  for (const entry of game.recent) {
    const span = document.createElement('span');
    span.className = entry.ok ? '' : 'miss';
    span.innerHTML = `<b>${entry.word}</b> — ${entry.text} &nbsp;·&nbsp; `;
    recent.appendChild(span);
  }

  // The needed letter lights up on the keyboard.
  for (const key of document.querySelectorAll('.kb-key')) {
    key.classList.toggle('needed', key.dataset.letter === needLetter(game));
  }
}

// ---- overlay panels: how to play, and the round-end screen ----
export function showHowTo(game, onStart) {
  $('panel-title').textContent = 'How to play';
  $('panel-body').innerHTML = `
    <h3>The twist — weave a chain</h3>
    <p>The loom gives you a starting word. Every word you weave must <b>start with the last
    letter</b> of the word before it: <b>LOOM ➜ MOON ➜ NEST ➜ TIGER…</b> One unbroken
    chain, 90 seconds, as many words as you can.</p>
    <h3>Rules</h3>
    <ul>
      <li>Words need <b>3+ letters</b> and must be real words in the loom's list.</li>
      <li>A word already in the thread cannot be woven again.</li>
      <li>A wrong guess costs nothing — read the reason and try again.</li>
    </ul>
    <h3>Controls</h3>
    <ul>
      <li><b>Type</b> letters on your keyboard, or <b>tap</b> the letters on screen.</li>
      <li><b>Enter</b> (or WEAVE IT) submits the word. <b>Backspace</b> deletes a letter.</li>
    </ul>
    <h3>Scoring</h3>
    <p><b>10 pts</b> per letter · <b>+5 pts</b> per link already in the chain ·
    <b>+25 pts</b> for a word of 6+ letters. Long chains pay best.</p>`;
  $('panel-btn').textContent = game.screen === 'play' ? 'Back to the loom' : 'Start weaving';
  $('overlay').classList.remove('hidden');
  $('panel-btn').onclick = onStart;
}

export function showEnd(game, onAgain) {
  saveBest(game);
  const words = game.chain.slice(1);
  $('panel-title').textContent = 'Round over!';
  $('panel-body').innerHTML = `
    <div class="end-stats">
      Final score: <b>${game.score} pts</b><br>
      Words woven: <b>${words.length}</b> · Best chain: <b>×${game.bestChain}</b><br>
      Longest word: <b>${game.longest}</b> · Best score ever: <b>${game.best.score}</b>
    </div>
    <p class="end-words">${words.length > 0 ? `Your thread: <b>${game.chain.join(' ➜ ')}</b>` : 'No words woven this time — the loom is patient. Try again!'}</p>`;
  $('panel-btn').textContent = 'Weave again';
  $('overlay').classList.remove('hidden');
  $('panel-btn').onclick = onAgain;
}

export function hideOverlay() {
  $('overlay').classList.add('hidden');
}
