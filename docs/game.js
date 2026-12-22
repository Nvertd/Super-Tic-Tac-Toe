// Rules only: no screens, no network. Marks are 0 (X) and 1 (O).
export const PLAYERS = 2;
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const DRAW = 'draw';

export const lineIn = cells => LINES.find(([a, b, c]) => (cells[a] === 0 || cells[a] === 1) && cells[a] === cells[b] && cells[a] === cells[c]) ?? null;

export function newGame(ids, first = 0, no = 1) {
  return {
    no, seats: ids, turn: first, phase: 'play',
    cells: Array.from({ length: 9 }, () => Array(9).fill(null)),
    boards: Array(9).fill(null), // null while open, then 0, 1 or 'draw'
    next: null, // the small board that must be played, or null for any open one
    last: null, winner: null, line: null,
  };
}

export const canPlay = (g, b) => g.phase === 'play' && g.boards[b] === null && (g.next === null || g.next === b);

// Returns false, changing nothing, when the move is not allowed.
export function play(g, id, b, c) {
  if (g.phase !== 'play' || g.seats[g.turn] !== id) return false;
  if (![b, c].every(n => Number.isInteger(n) && n >= 0 && n < 9)) return false;
  if (!canPlay(g, b) || g.cells[b][c] !== null) return false;
  const cells = g.cells[b];
  cells[c] = g.turn;
  g.last = [b, c];
  if (lineIn(cells)) g.boards[b] = g.turn;
  else if (cells.every(x => x !== null)) g.boards[b] = DRAW;
  g.line = lineIn(g.boards);
  if (g.line) g.winner = g.turn;
  if (g.line || g.boards.every(x => x !== null)) {
    g.phase = 'over';
    g.next = null;
    return true;
  }
  g.next = g.boards[c] === null ? c : null; // a finished board gives a free choice
  g.turn = 1 - g.turn;
  return true;
}
