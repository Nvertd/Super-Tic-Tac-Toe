// Connection to the game server: connect(options) -> { send(message), close() }
// with onMessage(message) and onStatus('open' | 'lost') callbacks.
import { WORKER_URL } from './config.js';

// Raise this whenever the messages between page and server change.
export const VERSION = 1;

// A plain list of what happened while connecting. It never contains names, keys
// or network addresses, so it is safe to paste into a chat.
// stage: 0 nothing yet, 1 server reached, 2 joined the room.
export const trace = { lines: [], stage: 0, tries: 0, onChange: null, began: Date.now() };
function note(text) {
  trace.lines.push(`${((Date.now() - trace.began) / 1000).toFixed(1)}s ${text}`);
  if (trace.lines.length > 120) trace.lines.shift();
  trace.onChange?.();
}
function stage(n) {
  trace.stage = n;
  trace.onChange?.();
}

const PING_MS = 4000;
const DEAD_MS = 20000;
const RETRY_MS = 2000;
const roomUrl = code => new URL('/room/' + code, WORKER_URL || location.href);

// How many players are in a room right now, or null when that cannot be known.
export async function playersHere(code) {
  try {
    const { here } = await (await fetch(roomUrl(code), { cache: 'no-store' })).json();
    return Number.isInteger(here) ? here : null;
  } catch { return null; }
}

export function connect({ code, key, profile, create, onMessage, onStatus }) {
  const url = roomUrl(code);
  url.protocol = url.protocol.replace('http', 'ws');
  let ws, seen, closed = false, retry;

  const again = () => {
    if (closed) return;
    onStatus('lost');
    clearTimeout(retry);
    retry = setTimeout(open, RETRY_MS);
  };
  const open = () => {
    if (closed) return;
    clearTimeout(retry);
    seen = Date.now();
    trace.tries++;
    stage(0);
    note(`attempt ${trace.tries}`);
    const mine = ws = new WebSocket(url);
    ws.onopen = () => {
      if (mine !== ws) return;
      note('server reached');
      stage(1);
      mine.send(JSON.stringify({ t: 'hello', key, create, v: VERSION, ...profile() }));
    };
    ws.onmessage = e => {
      if (mine !== ws || closed) return;
      seen = Date.now();
      if (e.data === 'pong') return;
      const msg = JSON.parse(e.data);
      if (msg.t === 'state') {
        if (trace.stage !== 2) { note('joined'); stage(2); onStatus('open'); }
        create = false;
      }
      onMessage(msg);
    };
    ws.onclose = e => { if (mine === ws) { note(`server connection closed, code ${e.code}`); again(); } };
  };
  open();

  const drop = () => { const old = ws; ws = { readyState: 3, close() {} }; old.close(); again(); };
  const beat = setInterval(() => {
    if (ws.readyState === 1) ws.send('ping');
    if (Date.now() - seen > DEAD_MS) { note(`no reply for ${DEAD_MS / 1000}s, starting over`); drop(); }
  }, PING_MS);
  // A phone that wakes up may hold a dead connection, so check it straight away.
  const wake = () => {
    if (document.hidden || closed) return;
    if (ws.readyState === 1) {
      const asked = Date.now(), mine = ws;
      ws.send('ping');
      setTimeout(() => { if (!closed && mine === ws && seen < asked) drop(); }, 3000);
    }
    else if (ws.readyState === 3) open(); // do not wait for the next try
  };
  document.addEventListener('visibilitychange', wake);

  return {
    send: msg => ws.readyState === 1 && ws.send(JSON.stringify(msg)),
    close() {
      closed = true;
      clearInterval(beat);
      clearTimeout(retry);
      document.removeEventListener('visibilitychange', wake);
      ws.close();
    },
  };
}
