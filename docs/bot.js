// The bot. It runs in a Web Worker in the host's browser and sees only what a
// player sees. chooseMove() is pure apart from its random numbers.
//
// Level 5 plays as well as it can. Lower levels are the same player with human
// limits rather than random moves:
//   sight    how many moves it looks ahead
//   miss     chance of not noticing a line someone can finish (diagonals more often)
//   tunnel   chance of a turn spent looking only at the small board in front of it,
//            forgetting where the move sends the other player
//   slack    how much worse a move may be and still seem just as good
// A crowded choice (free move) makes it miss more, as it does for people.
//   quirk    how strongly its personality bends its judgment
export const LEVELS = {
  1: { sight: 1, miss: .55, tunnel: .45, slack: .12, quirk: 1, winMiss: .1 },
  2: { sight: 2, miss: .35, tunnel: .2, slack: .07, quirk: .8, winMiss: 0 },
  3: { sight: 3, miss: .18, tunnel: .08, slack: .035, quirk: .6, winMiss: 0 },
  4: { sight: 5, miss: .06, tunnel: .02, slack: .012, quirk: .35, winMiss: 0 },
  5: { sight: 40, miss: 0, tunnel: 0, slack: 0, quirk: 0, winMiss: 0, ms: 1200 },
};

// Each bot gets one at random, and the page never says which.
//   mine, theirs   how much it cares about its own lines and about yours
//   grudge         extra care about your lines through boards you have already won
//   free           how much it hates giving you a free choice of board
//   careless       how much more easily it misses what you are about to finish
export const MOODS = {
  greedy: { mine: .8, theirs: -.45, grudge: 0, free: -.02, careless: .5 },
  cautious: { mine: -.45, theirs: .8, grudge: 0, free: .12, careless: -.3 },
  vengeful: { mine: -.2, theirs: 0, grudge: 2, free: 0, careless: 0 },
};

const LINES = [0o007, 0o070, 0o700, 0o111, 0o222, 0o444, 0o421, 0o124]; // the last two are diagonals
const FULL = 511, WIN = 1000;
const WINS = Uint8Array.from({ length: 512 }, (_, m) => (LINES.some(l => (m & l) === l) ? 1 : 0));

// How likely each side is to take a small board, if it were filled in at random.
// ODDS[mine << 9 | theirs] is the chance for "mine".
const ODDS = new Float32Array(512 * 512).fill(-1);
function odds(a, b) {
  const at = a << 9 | b;
  if (ODDS[at] >= 0) return ODDS[at];
  let v = 0;
  if (WINS[a]) v = 1;
  else if (!WINS[b] && (a | b) !== FULL) {
    let n = 0;
    for (let c = 0; c < 9; c++) {
      const bit = 1 << c;
      if ((a | b) & bit) continue;
      n++;
      v += (odds(a | bit, b) + odds(a, b | bit)) / 2;
    }
    v /= n;
  }
  return ODDS[at] = v;
}
for (let a = 0; a < 512; a++) for (let b = 0; b < 512; b++) if (!(a & b)) odds(a, b);

// A fast copy of the game: bit masks per small board, for the bot (0) and the other player (1).
function read(g, me) {
  const s = { cells: [new Int16Array(9), new Int16Array(9)], won: [0, 0], shut: 0, next: g.next === null ? -1 : g.next };
  for (let b = 0; b < 9; b++) {
    g.cells[b].forEach((x, c) => { if (x !== null) s.cells[x === me ? 0 : 1][b] |= 1 << c; });
    if (g.boards[b] === null) continue;
    s.shut |= 1 << b;
    if (g.boards[b] !== 'draw') s.won[g.boards[b] === me ? 0 : 1] |= 1 << b;
  }
  return s;
}

const mineOdds = new Float32Array(9), theirOdds = new Float32Array(9);
const NEUTRAL = { mine: 1, theirs: 1, grudge: 0, free: .03 };
function worth(s, w) { // from the bot's side, roughly -1 to 1
  for (let b = 0; b < 9; b++) {
    const bit = 1 << b;
    if (s.shut & bit) {
      mineOdds[b] = s.won[0] & bit ? 1 : 0;
      theirOdds[b] = s.won[1] & bit ? 1 : 0;
    } else {
      const x = s.cells[0][b], o = s.cells[1][b];
      mineOdds[b] = ODDS[x << 9 | o];
      theirOdds[b] = ODDS[o << 9 | x];
    }
  }
  let v = 0;
  for (let i = 0; i < 8; i++) {
    const [a, b, c] = TRIPLES[i];
    v += w.mine * mineOdds[a] * mineOdds[b] * mineOdds[c] - (w.theirs + (w.grudge && s.won[1] & LINES[i] ? w.grudge : 0)) * theirOdds[a] * theirOdds[b] * theirOdds[c];
  }
  return v;
}
const TRIPLES = LINES.map(l => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => l & 1 << i));

const LATE = Symbol('out of time');

export function chooseMove(g, level = 3, { mood, random = Math.random, now = () => performance.now(), ms } = {}) {
  const me = g.turn, s = read(g, me), L = LEVELS[level] ?? LEVELS[3], M = MOODS[mood], q = L.quirk;
  const w = M && q ? { mine: 1 + M.mine * q, theirs: 1 + M.theirs * q, grudge: M.grudge * q, free: .03 + M.free * q } : NEUTRAL;
  const moves = [];
  const list = into => {
    into.length = 0;
    for (let b = 0; b < 9; b++) {
      if (s.shut & 1 << b || (s.next >= 0 && s.next !== b)) continue;
      const free = FULL & ~(s.cells[0][b] | s.cells[1][b]);
      for (let c = 0; c < 9; c++) if (free & 1 << c) into.push(b * 9 + c);
    }
    return into;
  };
  list(moves);
  if (moves.length === 1) return { b: Math.floor(moves[0] / 9), c: moves[0] % 9, effort: 0 };

  // What escapes the bot this turn: lines per side, small board (9 is the big one).
  const crowd = moves.length > 12 ? 1.35 : 1;
  const unseen = [0, 1].map(side => Array.from({ length: 10 }, () => {
    let mask = 0;
    for (let i = 0; i < 8; i++) if (random() < L.miss * crowd * (i > 5 ? 1.5 : 1) * (side ? 1 + (M?.careless ?? 0) * q : .4)) mask |= 1 << i;
    return mask;
  }));
  // True when the mark at c finishes a line that the bot does not notice.
  const overlooks = (side, b, c) => {
    if (!L.miss || !unseen[side][b]) return false;
    const after = s.cells[side][b] | 1 << c;
    let done = false;
    for (let i = 0; i < 8; i++) if ((after & LINES[i]) === LINES[i]) { if (!(unseen[side][b] & 1 << i)) return false; done = true; }
    return done;
  };

  const tunnel = random() < L.tunnel;
  const sight = tunnel ? 1 : L.sight, end = L.ms ? now() + (ms ?? L.ms) : Infinity;
  let nodes = 0;
  const tried = new Int32Array(2 * 81); // moves that cut off a search elsewhere go first
  const lists = Array.from({ length: 82 }, () => []);

  // Plays a move, scores what follows for the side that moved, and takes it back.
  function after(side, move, depth, alpha, beta, ply) {
    const b = Math.floor(move / 9), c = move % 9, bit = 1 << b;
    const cells = s.cells[side], was = cells[b], won = s.won[side], shut = s.shut, next = s.next;
    cells[b] |= 1 << c;
    let v;
    if (WINS[cells[b]]) { s.won[side] |= bit; s.shut |= bit; }
    else if ((cells[b] | s.cells[1 - side][b]) === FULL) s.shut |= bit;
    if (s.won[side] !== won && WINS[s.won[side]]) v = WIN - ply;
    else if (s.shut === FULL) v = 0;
    else {
      s.next = s.shut & 1 << c ? -1 : c;
      v = depth <= 0 ? (side ? -worth(s, w) : worth(s, w)) - (s.next < 0 ? side ? .03 : w.free : 0) : -search(1 - side, depth, -beta, -alpha, ply + 1);
    }
    cells[b] = was; s.won[side] = won; s.shut = shut; s.next = next;
    return v;
  }
  function search(side, depth, alpha, beta, ply) {
    if (end !== Infinity && (++nodes & 511) === 0 && now() > end) throw LATE;
    const all = list(lists[ply]), rank = m => {
      const b = Math.floor(m / 9), c = m % 9;
      return (WINS[s.cells[side][b] | 1 << c] ? 1e9 : WINS[s.cells[1 - side][b] | 1 << c] ? 5e8 : 0) + (s.shut & 1 << c ? -1e6 : 0) + tried[side * 81 + m];
    };
    if (depth > 1) {
      const r = new Map(all.map(m => [m, rank(m)]));
      all.sort((x, y) => r.get(y) - r.get(x));
    }
    let best = -Infinity;
    for (const m of all) {
      if (overlooks(side, Math.floor(m / 9), m % 9)) continue;
      const v = after(side, m, depth - 1, Math.max(alpha, best), beta, ply);
      if (v > best) best = v;
      if (best >= beta) { tried[side * 81 + m] += depth * depth; break; }
    }
    // Everything it could think of was overlooked: judge the board as it stands.
    return best === -Infinity ? (side ? -worth(s, w) : worth(s, w)) : best;
  }

  // An obvious win of the whole game is taken, except now and then by the weakest level.
  const winning = moves.filter(m => {
    const b = Math.floor(m / 9);
    return WINS[s.cells[0][b] | 1 << m % 9] && WINS[s.won[0] | 1 << b];
  });
  if (winning.length && random() >= L.winMiss) return { b: Math.floor(winning[0] / 9), c: winning[0] % 9, effort: .2 };

  let scored = moves.map(m => [m, 0]), depth = L.ms ? 1 : sight, reached = 0;
  for (; depth <= sight; depth++) {
    try {
      let best = -Infinity;
      const round = [];
      for (const [m] of scored) {
        const v = !tunnel && overlooks(0, Math.floor(m / 9), m % 9) ? -.5 : after(0, m, depth - 1, best - L.slack - 1e-6, Infinity, 0);
        best = Math.max(best, v);
        round.push([m, v]);
      }
      scored = round.sort((x, y) => y[1] - x[1]);
      reached = depth;
      if (Math.abs(scored[0][1]) > WIN / 2 || depth > 81) break; // decided either way
    } catch (e) {
      if (e !== LATE) throw e;
      break;
    }
  }
  // Close calls: anything within its margin looks equally good. Equal best moves are shuffled.
  const top = scored[0][1], near = scored.filter(([, v]) => v >= top - L.slack - 1e-9);
  const [m] = near[Math.floor(random() * near.length)];
  return { b: Math.floor(m / 9), c: m % 9, effort: Math.min(1, scored.filter(([, v]) => v >= top - .05).length / 6 + (moves.length > 12 ? .25 : 0)), depth: reached, score: top };
}

// Quick when the move is obvious, slower when several look good.
export const pause = effort => 550 + effort * 1100 + Math.random() * 450;

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope && typeof postMessage === 'function') {
  onmessage = ({ data: { id, game, level, mood } }) => {
    const began = performance.now(), move = chooseMove(game, level, { mood });
    setTimeout(() => postMessage({ id, b: move.b, c: move.c }), Math.max(0, pause(move.effort) - (performance.now() - began)));
  };
}
