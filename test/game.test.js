import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newGame, play, canPlay, lineIn, DRAW, LINES } from '../docs/game.js';
import { Room, cleanName } from '../docs/room.js';
import { FIRST, SECOND, randomName } from '../docs/names.js';
import { chooseMove, MOODS } from '../docs/bot.js';
import { LEVELS, levelOf } from '../docs/traits.js';
import { STRINGS } from '../docs/strings.js';
import { CHANGES } from '../docs/changelog.js';
import { stamped } from '../stamp.js';

const rnd = n => Math.floor(Math.random() * n);
const moves = g => g.cells.flatMap((cells, b) => (canPlay(g, b) ? cells.flatMap((x, c) => (x === null ? [[b, c]] : [])) : []));

test('a square sends the opponent to the matching board', () => {
  const g = newGame(['a', 'b']);
  assert.equal(play(g, 'b', 0, 0), false, 'out of turn');
  assert.equal(play(g, 'a', 4, 2), true);
  assert.equal(g.next, 2);
  assert.equal(play(g, 'b', 4, 0), false, 'wrong board');
  assert.equal(play(g, 'b', 2, 4), true);
  assert.equal(play(g, 'a', 4, 2), false, 'square taken');
  for (const bad of [[9, 0], [-1, 0], [4, 9], [4.5, 1], ['4', 1], [undefined, 1], [4, null]]) assert.equal(play(g, 'a', ...bad), false);
  assert.equal(play(g, 'a', 4, 4), true, 'can send back to the same board');
  assert.equal(g.next, 4);
});

test('being sent to a finished board gives a free choice', () => {
  for (const done of [0, 1, DRAW]) {
    const g = newGame(['a', 'b']);
    g.boards[2] = done;
    play(g, 'a', 4, 2);
    assert.equal(g.next, null);
    assert.equal(play(g, 'b', 2, 0), false, 'finished boards stay closed');
    assert.equal(play(g, 'b', 7, 0), true);
  }
  const g = newGame(['a', 'b']); // winning a board with the square that points at itself
  g.cells[4][3] = g.cells[4][5] = 0;
  play(g, 'a', 4, 4);
  assert.equal(g.boards[4], 0);
  assert.equal(g.next, null);
});

test('drawn boards help nobody, and a full table without a line is a draw', () => {
  assert.equal(lineIn([DRAW, DRAW, DRAW, null, null, null, null, null, null]), null);
  const g = newGame(['a', 'b']);
  g.boards = [0, 1, 0, 0, 1, 1, 1, 0, null];
  g.cells[8] = [0, 1, 0, 0, 1, 1, 1, 0, null];
  assert.equal(play(g, 'a', 8, 8), true);
  assert.deepEqual([g.boards[8], g.phase, g.winner, g.next], [DRAW, 'over', null, null]);
});

test('every line on the big board wins, for either player', () => {
  for (const line of LINES) for (const who of [0, 1]) {
    const g = newGame(['a', 'b'], who), [x, y, z] = line;
    g.boards[x] = g.boards[y] = who;
    g.cells[z][0] = g.cells[z][1] = who;
    assert.ok(play(g, 'ab'[who], z, 2));
    assert.deepEqual([g.phase, g.winner, g.line], ['over', who, line]);
    assert.equal(play(g, 'ab'[1 - who], 0, 0), false, 'nothing after the end');
  }
});

test('5000 random games always finish correctly', () => {
  const ends = { 0: 0, 1: 0, null: 0 };
  for (let r = 0; r < 5000; r++) {
    const g = newGame(['a', 'b'], r % 2);
    let n = 0;
    while (g.phase === 'play') {
      const all = moves(g);
      assert.ok(all.length, 'there is always a move');
      assert.ok(play(g, g.seats[g.turn], ...all[rnd(all.length)]));
      assert.ok(++n <= 81);
    }
    g.boards.forEach((b, i) => {
      const l = lineIn(g.cells[i]);
      if (b === 0 || b === 1) assert.equal(g.cells[i][l[0]], b);
      else assert.equal(l, null);
    });
    ends[g.winner]++;
  }
  assert.ok(ends[0] && ends[1] && ends.null, JSON.stringify(ends));
});

const K = n => ('key' + n).padEnd(20, 'x');
function table() {
  const got = {};
  const room = new Room({ send: (k, m) => { (got[k] ??= []).push(structuredClone(m)); }, save: d => { room_.saved = JSON.parse(JSON.stringify(d)); } });
  const room_ = { room, got, last: k => got[k].filter(m => m.t === 'state').at(-1) };
  return room_;
}
const finish = room => { while (room.game.phase === 'play') { const g = room.game, all = moves(g), [b, c] = all[rnd(all.length)]; room.message(room.players.find(p => p.id === g.seats[g.turn]).key, { t: 'play', no: g.no, b, c }); } };

test('room: joining, limits and refusals', () => {
  const { room, got } = table();
  assert.equal(room.join(K(1), {}), 'missing');
  assert.equal(room.join('short', { create: true }), 'bad');
  assert.equal(room.join(K(1), { create: true, name: 'A!n n' }), null);
  assert.equal(room.players[0].name, 'Ann');
  assert.equal(room.join(K(2), { create: true }), 'taken');
  room.message(K(1), { t: 'start' });
  assert.equal(room.game, null, 'needs two');
  assert.equal(room.join(K(2), { name: '小明' }), null);
  assert.equal(room.join(K(3), {}), 'full');
  assert.ok(SECOND.some(w => room.players[1].name.endsWith(w)), 'names in other scripts become a random one');
  room.message(K(2), { t: 'start' });
  assert.equal(room.game, null, 'only the host starts');
  assert.ok(!JSON.stringify(Object.values(got)).includes(K(1)), 'keys stay private');
  room.offline(K(2));
  assert.equal(room.join(K(3), {}), null, 'an empty seat can be taken');
  assert.deepEqual(room.players.map(p => p.key), [K(1), K(3)]);
  room.message(K(3), { t: 'kick', id: 'p1' });
  assert.equal(room.players.length, 2);
  room.message(K(1), { t: 'kick', id: 'p3' });
  assert.equal(room.players.length, 1);
  assert.equal(got[K(3)].at(-1).code, 'removed');
});

test('room: pause, rejoin, restart, host handover and rematches', () => {
  const T = table(), { room } = T;
  room.join(K(1), { create: true, name: 'A' });
  room.join(K(2), { name: 'B' });
  room.message(K(1), { t: 'start' });
  const turnKey = () => room.players.find(p => p.id === room.game.seats[room.game.turn]).key;
  room.message(turnKey(), { t: 'play', no: 1, b: 4, c: 4 });
  assert.equal(room.game.cells[4].filter(x => x !== null).length, 1);
  room.message(turnKey(), { t: 'play', no: 99, b: 4, c: 0 });
  assert.equal(room.game.cells[4][0], null, 'moves for another game are ignored');
  room.offline(K(1));
  assert.equal(T.last(K(2)).host, 'p2');
  assert.equal(room.join(K(3), {}), 'playing');
  const before = JSON.stringify(room.game);
  room.message(turnKey(), { t: 'play', no: 1, b: 4, c: 0 });
  assert.equal(JSON.stringify(room.game), before, 'paused');
  room.join(K(1), { name: 'A' });
  assert.equal(T.last(K(2)).host, 'p1', 'the owner gets the room back');
  assert.equal(new Room({ send() {}, save() {} }, T.saved).game.cells[4][4], room.game.cells[4][4], 'survives a restart');
  finish(room);
  room.offline(K(2));
  assert.equal(room.join(K(3), {}), 'playing', 'nobody new until the host is back in the room');
  assert.equal(room.join(K(2), { name: 'B' }), null, 'the seat is kept on the result screen');
  let first = room.first;
  for (let i = 0; i < 12; i++) {
    room.message(K(1), { t: 'start' });
    assert.notEqual(room.first, first, 'players take turns starting');
    assert.deepEqual(room.game.seats, ['p1', 'p2'], 'marks stay the same');
    first = room.first;
    finish(room);
  }
  room.message(K(2), { t: 'lobby' });
  assert.ok(room.game, 'only the host goes back');
  room.message(K(1), { t: 'lobby' });
  assert.equal(room.game, null);
  assert.equal(T.got[K(2)].filter(m => m.t === 'notice').length, 1);
  room.offline(K(2));
  assert.equal(room.join(K(3), {}), null);
});

test('room: the host chooses who goes first', () => {
  const T = table(), { room } = T;
  room.join(K(1), { create: true });
  room.join(K(2), {});
  room.message(K(2), { t: 'first', id: 'p2' });
  assert.equal(room.pick, null, 'only the host chooses');
  room.message(K(1), { t: 'first', id: 'p9' });
  assert.equal(room.pick, null, 'only someone in the room');
  for (const [id, seat] of [['p2', 1], ['p1', 0]]) {
    room.message(K(1), { t: 'first', id });
    assert.equal(T.last(K(2)).pick, id);
    room.message(K(1), { t: 'start' });
    assert.equal(room.game.turn, seat);
    finish(room);
    room.message(K(1), { t: 'start' });
    assert.equal(room.game.turn, 1 - seat, 'a rematch swaps');
    room.message(K(1), { t: 'lobby' });
  }
  room.message(K(1), { t: 'first', id: null });
  const seen = new Set();
  for (let i = 0; i < 60; i++) { room.message(K(1), { t: 'start' }); seen.add(room.game.turn); room.message(K(1), { t: 'lobby' }); }
  assert.equal(seen.size, 2, 'random reaches both');
  room.message(K(1), { t: 'first', id: 'p2' });
  room.message(K(1), { t: 'kick', id: 'p2' });
  room.join(K(3), {});
  assert.equal(T.last(K(1)).pick, null, 'back to random when they go');
});

test('every random name fits the rules for names', () => {
  for (const a of FIRST) for (const b of SECOND) assert.equal(cleanName(a + b), a + b);
  assert.equal(new Set(FIRST).size * new Set(SECOND).size, FIRST.length * SECOND.length);
  assert.ok(new Set(Array.from({ length: 50 }, randomName)).size > 30);
});

test('room: bots', () => {
  const T = table(), { room } = T;
  room.join(K(1), { create: true });
  room.message(K(1), { t: 'addbot', traits: { sight: 99, miss: 'x' } });
  assert.equal(levelOf(room.players[1].traits), 3, 'odd traits become the middle level');
  room.message(K(1), { t: 'addbot' });
  assert.equal(room.players.length, 2);
  assert.ok(MOODS[T.last(K(1)).players[1].mood], 'every bot has a personality');
  room.message(K(1), { t: 'traits', traits: LEVELS[5] });
  assert.equal(levelOf(T.last(K(1)).players[1].traits), 5);
  room.message(K(1), { t: 'traits', traits: { ...LEVELS[5], miss: 40 } });
  assert.equal(levelOf(T.last(K(1)).players[1].traits), 0, 'a changed trait makes it custom');
  assert.equal(room.players[1].traits.miss, 40);
  room.offline(K(1));
  assert.equal(room.host, undefined, 'a bot is never the host');
  room.join(K(1), {});
  room.message(K(1), { t: 'first', id: 'p2' });
  room.message(K(1), { t: 'start' });
  room.message(K(1), { t: 'play', no: 1, b: 0, c: 0 });
  assert.equal(room.game.last, null, 'not your turn');
  room.message(K(1), { t: 'bot', no: 1, b: 0, c: 0 });
  assert.deepEqual(room.game.last, [0, 0]);
  room.message(K(1), { t: 'bot', no: 1, b: 0, c: 1 });
  assert.deepEqual(room.game.last, [0, 0], 'no bot moves on your turn');
  assert.equal(room.join(K(2), {}), 'playing');
  room.message(K(1), { t: 'lobby' });
  assert.equal(room.join(K(2), {}), null, 'a friend takes the seat of the bot');
  assert.ok(!room.players.some(p => p.bot));
  room.message(K(2), { t: 'bot', no: 1, b: 0, c: 1 });
});

test('the bot always plays legal moves and takes a won game', () => {
  for (let level = 1; level <= 5; level++) for (let r = 0; r < 4; r++) {
    const g = newGame(['a', 'b'], r % 2);
    while (g.phase === 'play') { const m = chooseMove(g, LEVELS[level], { ms: 4, mood: ['greedy', 'cautious', 'vengeful', undefined][r] }); assert.ok(play(g, g.seats[g.turn], m.b, m.c)); }
  }
  for (let level = 2; level <= 5; level++) for (let r = 0; r < 20; r++) {
    const g = newGame(['a', 'b']);
    g.boards[0] = g.boards[1] = 0;
    g.cells[2][0] = g.cells[2][4] = 0;
    const m = chooseMove(g, LEVELS[level], { ms: 4 });
    assert.deepEqual([m.b, m.c], [2, 8]);
    const blind = chooseMove(g, { ...LEVELS[level], winMiss: 100 }, { ms: 4 });
    assert.notDeepEqual([blind.b, blind.c], [2, 8], 'a missed win stays missed');
  }
});

test('every language has the same texts', () => {
  const holes = s => (JSON.stringify(s).match(/\{\w+\}/g) ?? []).sort().join();
  for (const [tag, texts] of Object.entries(STRINGS)) {
    assert.deepEqual(Object.keys(texts).sort(), Object.keys(STRINGS.en).sort(), tag);
    for (const k in texts) assert.equal(holes(texts[k]), holes(STRINGS.en[k]), `${tag} ${k}`);
    assert.equal(texts.rules.length, STRINGS.en.rules.length);
  }
});

test('change log: newest first, and complete in every language', () => {
  const dates = CHANGES.map(c => c.date);
  assert.deepEqual(dates, [...new Set(dates)].sort().reverse());
  for (const x of CHANGES.flatMap(c => c.items)) {
    for (const tag of Object.keys(STRINGS)) assert.ok(x[tag], x.en + ' ' + tag);
    assert.match(x.build, /^[0-9a-f]{7}$/, x.en + ': run `npm run stamp`');
  }
});

test('debug log: off by default, host only, no names, keys or bot personality', () => {
  for (const debug of [undefined, true]) {
    const T = table(), { room, got } = T;
    room.join(K(1), { name: 'Secretname', create: true, debug });
    room.join(K(2), { name: 'Secretname', debug: true });
    room.message(K(2), { t: 'note', text: 'device\n1x1' });
    for (const i of [1, 2]) room.message(K(i), { t: 'log' });
    assert.ok(!got[K(2)].some(m => m.t === 'log'));
    const log = got[K(1)].find(m => m.t === 'log');
    if (!debug) { assert.equal(log, undefined); assert.equal(room.logs.entries.length, 0); continue; }
    room.message(K(1), { t: 'kick', id: 'p2' });
    room.message(K(1), { t: 'addbot' });
    room.message(K(1), { t: 'start' });
    const text = JSON.stringify(room.logs.entries);
    assert.match(text, /p2 device 1x1/);
    assert.match(text, /first p\d, bot/);
    assert.ok(!/Secretname|greedy|cautious|vengeful/.test(text) && !text.includes(K(1)));
  }
});

test('debug log: a new entry after a game ends or a player leaves, not after a reload', () => {
  const T = table(), { room } = T, logs = () => room.logs.entries;
  room.join(K(1), { create: true, debug: true });
  room.join(K(2), {});
  room.message(K(1), { t: 'start' });
  room.offline(K(2));
  room.join(K(2), {});
  finish(room);
  assert.equal(logs().length, 1);
  assert.match(logs()[0].lines.at(-1), /(win p\d|draw)$/);
  room.message(K(1), { t: 'start' });
  assert.equal(logs().length, 2);
  room.message(K(2), { t: 'leave' });
  room.offline(K(2)); // the connection closes right after
  assert.match(logs()[1].lines.at(-1), /p2 left$/);
  room.join(K(2), {});
  assert.equal(logs().length, 3);
  assert.match(logs()[2].lines[0], /game 2 play/);
  room.message(K(1), { t: 'lobby' });
  room.message(K(1), { t: 'start' });
  assert.equal(logs().length, 4);
  assert.deepEqual(new Room({ send() {}, save() {} }, T.saved).logs.toJSON(), room.logs.toJSON());
});

test('odd messages do no harm', () => {
  const { room } = table();
  room.join(K(1), { create: true });
  room.join(K(2), {});
  room.message(K(1), { t: 'start' });
  for (const m of [null, 5, {}, { t: 'x' }, { t: 'play' }, { t: 'play', no: 1, b: {}, c: [] }, { t: '__proto__' }, { t: 'kick' }]) for (const k of [K(1), K(2), K(9)]) room.message(k, m);
  assert.equal(room.game.last, null);
  assert.equal(cleanName({}), '');
});

test('the page carries the tag of its current files', () => {
  assert.equal(readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8'), stamped(), 'run npm run stamp');
});
