// The referee: one Room per game code, run by the Cloudflare Durable Object.
import { newGame, play, PLAYERS } from './game.js';
import { randomName } from './names.js';
import { cleanTraits } from './traits.js';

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
    this.pick = data?.pick ?? null; // player id the host chose to go first, or null for random
  }

  toJSON() {
    const { players, owner, game, nextId, nextNo, first, pick } = this;
    return { players, owner, game, nextId, nextNo, first, pick };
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
      }
      p = { key, id: 'p' + this.nextId++ };
      if (msg.create) this.owner = key;
      this.players.push(p);
    }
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
    this.push();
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
        break;
      case 'bot': { // the bot thinks in the host's browser; its moves are checked like any other
        const bot = g && this.players.find(x => x.bot && x.id === g.seats[g.turn]);
        if (!isHost || !bot || this.paused || msg.no !== g.no || !play(g, bot.id, msg.b, msg.c)) return;
        break;
      }
      case 'addbot':
        if (!isHost || g || this.players.length >= PLAYERS) return;
        this.players.push({ key: 'bot', id: 'p' + this.nextId++, name: randomName(), avatar: '', bot: true, online: true, traits: cleanTraits(msg.traits), mood: MOODS[crypto.getRandomValues(new Uint8Array(1))[0] % 3] });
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
    const players = this.players.map(({ id, name, online, bot, traits, mood }) => ({ id, name, online, bot, traits: bot && cleanTraits(traits), mood }));
    for (const p of this.players) if (p.online && !p.bot) {
      this.send(p.key, { t: 'state', you: p.id, host: this.host?.id, players, pick: this.players.some(x => x.id === this.pick) ? this.pick : null, game: this.game });
    }
  }

  // Pictures are bulky, so they travel only when someone joins or changes one.
  sendAvatars() {
    const avatars = Object.fromEntries(this.players.map(p => [p.id, p.avatar]));
    for (const p of this.players) if (p.online && !p.bot) this.send(p.key, { t: 'avatars', avatars });
  }
}
