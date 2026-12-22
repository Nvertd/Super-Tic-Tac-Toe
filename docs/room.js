// The referee: one Room per game code, run by the Cloudflare Durable Object.
import { newGame, play, PLAYERS } from './game.js';

export const NAME_MAX = 12;
// Letters and digits of any language, so 小明 and ゆき work too.
export const cleanName = s =>
  (typeof s === 'string' ? [...s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '')].slice(0, NAME_MAX).join('') : '');
const cleanAvatar = s =>
  typeof s === 'string' && s.length < 40000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : '';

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
    this.pick = data?.pick ?? null; // player id the host chose to go first, or null for random
    this.score = data?.score ?? {}; // player id -> games won against the current opponent
  }

  toJSON() {
    const { players, owner, game, nextId, nextNo, first, pick, score } = this;
    return { players, owner, game, nextId, nextNo, first, pick, score };
  }

  // Returns an error code, or null when the player is in.
  join(key, msg) {
    if (typeof key !== 'string' || key.length < 16 || key.length > 64) return 'bad';
    let p = this.players.find(x => x.key === key);
    if (!p) {
      if (msg.create ? this.players.length : !this.players.length) return msg.create ? 'taken' : 'missing';
      if (this.game && this.game.phase !== 'over') return 'playing';
      if (this.players.length >= PLAYERS) { // whoever has been away longest makes room
        const away = this.players.filter(x => !x.online).sort((a, b) => (a.leftAt ?? 0) - (b.leftAt ?? 0))[0];
        if (!away) return 'full';
        this.players = this.players.filter(x => x !== away);
        this.game = null;
      }
      p = { key, id: 'p' + this.nextId++ };
      if (msg.create) this.owner = key;
      this.players.push(p);
      this.score = {}; // a new pair starts from zero
    }
    p.online = true;
    delete p.leftAt;
    this.setProfile(p, msg);
    this.push();
    this.sendAvatars();
    return null;
  }

  setProfile(p, msg) {
    p.name = cleanName(msg.name) || 'Player';
    p.avatar = cleanAvatar(msg.avatar);
  }

  offline(key) {
    const p = this.players.find(x => x.key === key);
    if (!p || !p.online) return;
    p.online = false;
    p.leftAt = Date.now();
    this.push();
  }

  // The owner while they are here, otherwise whoever is.
  get host() {
    return this.players.find(p => p.online && p.key === this.owner) ?? this.players.find(p => p.online);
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
        if (g.winner !== null) this.score[p.id] = (this.score[p.id] ?? 0) + 1;
        break;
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
        break;
      }
      case 'first':
        if (!isHost || g || (msg.id !== null && !this.players.some(x => x.id === msg.id))) return;
        this.pick = msg.id;
        break;
      case 'lobby':
        if (!isHost || !g) return;
        this.game = null;
        for (const x of this.players) if (x !== p && x.online) this.send(x.key, { t: 'notice', code: g.phase === 'over' ? 'back' : 'ended', name: p.name });
        break;
      case 'kick': {
        const who = this.players.find(x => x.id === msg.id);
        if (!isHost || g || !who || who === p) return;
        this.players = this.players.filter(x => x !== who);
        if (who.key === this.owner) this.owner = p.key; // removed for good, so the room changes hands
        this.score = {};
        this.send(who.key, { t: 'error', code: 'removed' });
        break;
      }
      default:
        return;
    }
    this.push();
  }

  push() {
    this.save(this.toJSON());
    const players = this.players.map(({ id, name, online }) => ({ id, name, online }));
    for (const p of this.players) if (p.online) {
      this.send(p.key, { t: 'state', you: p.id, host: this.host?.id, players, score: this.score, pick: this.players.some(x => x.id === this.pick) ? this.pick : null, game: this.game });
    }
  }

  // Pictures are bulky, so they travel only when someone joins or changes one.
  sendAvatars() {
    const avatars = Object.fromEntries(this.players.map(p => [p.id, p.avatar]));
    for (const p of this.players) if (p.online) this.send(p.key, { t: 'avatars', avatars });
  }
}
