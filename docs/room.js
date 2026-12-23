// The referee: one Room per game code, run by the Cloudflare Durable Object.
import { DRAW, newGame, play, PLAYERS } from './game.js';
import { randomName } from './names.js';
import { cleanTraits } from './traits.js';
import { DebugLog } from './debuglog.js';

export const NAME_MAX = 12;
// English letters and digits only.
export const cleanName = s => (typeof s === 'string' ? s.replace(/[^A-Za-z0-9]/g, '').slice(0, NAME_MAX) : '');
const cleanAvatar = s =>
  typeof s === 'string' && s.length < 40000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';

const MOODS = ['greedy', 'cautious', 'vengeful'];

export class Room {
  // send(key, message) delivers to one player; save(data) persists the room.
  constructor({ send, save }, data) {
    this.send = send;
    this.save = save;
    this.players = data?.players ?? []; // key is private to its owner; id is public
    this.owner = data?.owner ?? null; // who created the room
    this.game = data?.game ?? null;
    this.nextId = data?.nextId ?? 1;
    this.nextNo = data?.nextNo ?? 1;
    this.first = data?.first ?? null; // who started the last game
    this.debug = data?.debug ?? false; // chosen when the room is created
    this.logs = new DebugLog(() => this.summary(), data?.logs);
    this.pick = data?.pick ?? null; // player id the host chose to go first, or null for random
  }

  toJSON() {
    const { players, owner, game, nextId, nextNo, first, pick, debug } = this;
    return { players, owner, game, nextId, nextNo, first, pick, debug, logs: this.logs.toJSON() };
  }

  // Debug mode only. Players appear as p1, p2... and never by name.
  log(text) {
    if (this.debug) this.logs.add(text);
  }
  // The first line of every log entry.
  summary() {
    const g = this.game, who = this.players.map(p => p.id + (p.bot ? ' bot' : p.online ? '' : ' offline')).join(', ');
    if (!g) return `here: ${who}; no game`;
    const boards = g.boards.map(b => (b === null ? '-' : b === DRAW ? '=' : 'XO'[b])).join('');
    return `here: ${who}; game ${g.no} ${g.phase}, turn ${g.seats[g.turn]}, boards ${boards}, next ${g.next === null ? 'any' : g.next + 1}`;
  }
  // Boards and squares count from 1, left to right and top to bottom.
  logMove(id, b, c) {
    const g = this.game, won = g.boards[b];
    this.log(`${id} board ${b + 1} square ${c + 1}${won === null ? '' : won === DRAW ? ', board drawn' : ', board won'}`);
    if (g.phase !== 'over') return;
    this.log(g.winner === null ? 'draw' : 'win ' + g.seats[g.winner]);
    this.logs.end();
  }

  // Returns an error code, or null when the player is in.
  join(key, msg) {
    if (typeof key !== 'string' || key.length < 16 || key.length > 64) return 'bad';
    let p = this.players.find(x => x.key === key);
    if (!p) {
      if (msg.create ? this.players.length : !this.players.length) return msg.create ? 'taken' : 'missing';
      if (this.game) return 'playing';
      if (this.players.length >= PLAYERS) { // whoever has been away longest makes room, then a bot
        const away = this.players.filter(x => !x.online).sort((a, b) => (a.leftAt ?? 0) - (b.leftAt ?? 0))[0] ?? this.players.find(x => x.bot);
        if (!away) return 'full';
        this.players = this.players.filter(x => x !== away);
        this.log(away.id + ' replaced');
      }
      p = { key, id: 'p' + this.nextId++ };
      if (msg.create) {
        this.owner = key;
        this.debug = msg.debug === true;
        this.logs = new DebugLog(() => this.summary());
      }
      this.players.push(p);
      this.log(p.id + ' join');
    } else this.log(p.id + ' rejoin');
    p.online = true;
    delete p.leftAt;
    this.setProfile(p, msg);
    this.push();
    this.sendAvatars();
    return null;
  }

  setProfile(p, msg) {
    p.name = cleanName(msg.name) || p.name || randomName();
    p.avatar = cleanAvatar(msg.avatar);
  }

  offline(key) {
    const p = this.players.find(x => x.key === key);
    if (!p || !p.online) return;
    p.online = false;
    p.leftAt = Date.now();
    this.log(p.id + ' offline');
    this.push();
  }

  // Left on purpose, which ends the log entry. Losing the connection or reloading doesn't.
  left(p) {
    p.online = false;
    p.leftAt = Date.now();
    this.log(p.id + ' left');
    this.logs.end();
  }

  // The owner while they are here, otherwise whoever is.
  get host() {
    return this.players.find(p => p.online && p.key === this.owner) ?? this.players.find(p => p.online && !p.bot);
  }

  // Nobody can move until both players are here.
  get paused() {
    return this.players.filter(p => p.online).length < PLAYERS;
  }

  message(key, msg) {
    const p = this.players.find(x => x.key === key);
    if (!p || !msg) return;
    const isHost = p === this.host, g = this.game;
    switch (msg.t) {
      case 'play':
        if (!g || this.paused || msg.no !== g.no || !play(g, p.id, msg.b, msg.c)) return;
        this.logMove(p.id, msg.b, msg.c);
        break;
      case 'bot': { // the bot thinks in the host's browser; its moves are checked like any other
        const bot = g && this.players.find(x => x.bot && x.id === g.seats[g.turn]);
        if (!isHost || !bot || this.paused || msg.no !== g.no || !play(g, bot.id, msg.b, msg.c)) return;
        this.logMove(bot.id, msg.b, msg.c);
        break;
      }
      case 'addbot':
        if (!isHost || g || this.players.length >= PLAYERS) return;
        this.players.push({ key: 'bot', id: 'p' + this.nextId++, name: randomName(), avatar: '', bot: true, online: true, traits: cleanTraits(msg.traits), mood: MOODS[crypto.getRandomValues(new Uint8Array(1))[0] % 3] });
        this.log(this.players.at(-1).id + ' bot added');
        break;
      case 'traits': {
        const bot = this.players.find(x => x.bot);
        if (!isHost || g || !bot) return;
        bot.traits = cleanTraits(msg.traits);
        break;
      }
      case 'profile':
        this.setProfile(p, msg);
        this.sendAvatars();
        break;
      case 'start': {
        if (!isHost || this.paused || (g && g.phase !== 'over')) return;
        // From the room the host's choice counts. Rematches take turns. Marks stay the same.
        const ids = this.players.map(x => x.id), chosen = ids.indexOf(this.pick);
        const start = g ? 1 - ids.indexOf(this.first) : chosen >= 0 ? chosen : crypto.getRandomValues(new Uint8Array(1))[0] % PLAYERS;
        this.first = ids[start];
        this.game = newGame(ids, start, this.nextNo++);
        const bot = this.players.find(x => x.bot);
        this.log(`start game ${this.game.no}, first ${this.first}${bot ? `, bot ${JSON.stringify(bot.traits)}` : ''}`); // not its personality, which stays a secret
        break;
      }
      case 'first':
        if (!isHost || g || (msg.id !== null && !this.players.some(x => x.id === msg.id))) return;
        this.pick = msg.id;
        break;
      case 'lobby':
        if (!isHost || !g) return;
        this.log(g.phase === 'over' ? 'back to room' : 'game ended by host');
        if (g.phase !== 'over') this.logs.end(); // a finished game has already ended its entry
        this.game = null;
        for (const x of this.players) if (x !== p && x.online) this.send(x.key, { t: 'notice', code: g.phase === 'over' ? 'back' : 'ended', name: p.name });
        break;
      case 'kick': {
        const who = this.players.find(x => x.id === msg.id);
        if (!isHost || g || !who || who === p) return;
        this.players = this.players.filter(x => x !== who);
        if (who.key === this.owner) this.owner = p.key; // removed for good, so the room changes hands
        this.send(who.key, { t: 'error', code: 'removed' });
        this.log('removed ' + who.id);
        if (!who.bot && who.online) this.logs.end();
        break;
      }
      case 'leave':
        this.left(p);
        break;
      case 'note': // device details and errors reported by a player's browser
        if (typeof msg.text === 'string') this.log(`${p.id} ${msg.text.replace(/\s+/g, ' ').slice(0, 180)}`);
        return;
      case 'log':
        if (isHost && this.debug) this.send(key, { t: 'log', entries: this.logs.entries });
        return;
      default:
        return;
    }
    this.push();
  }

  push() {
    this.save(this.toJSON());
    const players = this.players.map(({ id, name, online, bot, traits, mood }) => ({ id, name, online, bot, traits: bot && cleanTraits(traits), mood }));
    for (const p of this.players) if (p.online && !p.bot) {
      this.send(p.key, { t: 'state', you: p.id, debug: this.debug, host: this.host?.id, players, pick: this.players.some(x => x.id === this.pick) ? this.pick : null, game: this.game });
    }
  }

  // Pictures are bulky, so they travel only when someone joins or changes one.
  sendAvatars() {
    const avatars = Object.fromEntries(this.players.map(p => [p.id, p.avatar]));
    for (const p of this.players) if (p.online && !p.bot) this.send(p.key, { t: 'avatars', avatars });
  }
}
