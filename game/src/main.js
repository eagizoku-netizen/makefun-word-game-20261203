// Boot and the one loop: the round clock ticks on a timer, every keypress and tap goes
// through submitWord, and render() paints the whole state after each change.
//
// ?seed=N fixes the opening word. ?shot=howto|play|play2|end (with &seed=N) stages that
// scene instead of running the loop, paints it once and sets window.__shotReady.
import {
  ROUND_SECONDS, blip, buildKeyboard, createGame, hideOverlay, needLetter, render,
  showEnd, showHowTo, startRound, submitWord, tick,
} from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const status = document.getElementById('status');

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  buildKeyboard(() => {});
  const game = stageShot(name, seed);
  render(game);
  window.__shotReady = true;
}

function runGame() {
  const game = createGame(seed);
  game.best = { score: 0, chain: 0 };
  try {
    game.best = {
      score: Number.parseInt(window.localStorage.getItem('wordloom-best-score') ?? '0', 10) || 0,
      chain: Number.parseInt(window.localStorage.getItem('wordloom-best-chain') ?? '0', 10) || 0,
    };
  } catch { /* best stays 0 */ }

  buildKeyboard((letter) => {
    if (game.screen !== 'play') return;
    if (game.typed.length < 8) game.typed += letter;
    render(game);
  });

  let lastTick = performance.now();
  const clock = window.setInterval(() => {
    if (game.screen !== 'play') return;
    const now = performance.now();
    const elapsed = (now - lastTick) / 1000;
    lastTick = now;
    if (tick(game, elapsed)) {
      window.clearInterval(clock);
      render(game);
      announce(`Time up. Score ${game.score}.`);
      showEnd(game, () => { hideOverlay(); restart(); });
    } else {
      render(game);
    }
  }, 250);

  function restart() {
    startRound(game);
    lastTick = performance.now();
    render(game);
    announce(`Playing. Weave a word starting with ${needLetter(game)}. ${ROUND_SECONDS} seconds.`);
  }

  function weave() {
    if (game.screen !== 'play' || game.typed === '') return;
    const result = submitWord(game, game.typed);
    blip(game, result.ok);
    if (result.ok) announce(`Wove ${game.typed}. ${result.points} points. Score ${game.score}.`);
    else announce(result.reason);
    render(game);
  }

  document.getElementById('weave-btn').addEventListener('click', weave);
  document.getElementById('clear-btn').addEventListener('click', () => {
    if (game.screen !== 'play') return;
    game.typed = '';
    render(game);
  });
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    game.soundOn = !game.soundOn;
    event.currentTarget.textContent = `Sound: ${game.soundOn ? 'on' : 'off'}`;
    event.currentTarget.setAttribute('aria-pressed', String(game.soundOn));
  });
  document.getElementById('howto-btn').addEventListener('click', () => {
    showHowTo(game, () => hideOverlay());
  });

  document.addEventListener('keydown', (event) => {
    if (game.screen !== 'play') {
      if ((event.key === 'Enter' || event.key === ' ') && !document.getElementById('overlay').classList.contains('hidden')) {
        event.preventDefault();
        document.getElementById('panel-btn').click();
      }
      return;
    }
    if (event.key === 'Enter') { event.preventDefault(); weave(); }
    else if (event.key === 'Backspace') { event.preventDefault(); game.typed = game.typed.slice(0, -1); render(game); }
    else if (/^[a-zA-Z]$/.test(event.key)) {
      if (game.typed.length < 8) game.typed += event.key.toUpperCase();
      render(game);
    }
  });

  render(game);
  showHowTo(game, () => {
    hideOverlay();
    startRound(game);
    lastTick = performance.now();
    render(game);
    announce(`Playing. Weave a word starting with ${needLetter(game)}. ${ROUND_SECONDS} seconds.`);
  });
  announce('Wordloom. Press Enter or click Start weaving to begin.');
}

if (shot) runShot(shot);
else runGame();
