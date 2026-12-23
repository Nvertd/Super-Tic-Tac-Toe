import { DRAW, PLAYERS, canPlay, lineIn } from './game.js';
import { connect, playersHere, trace, VERSION } from './net.js';
import { t, LANGUAGES, language, setLanguage } from './strings.js';
import { randomName } from './names.js';
import { entryName, githubLink, logFile } from './debuglog.js';
import { GAMES_URL, LOG_BRANCH, REPORT_REPO } from './config.js';
import { cleanName, NAME_MAX } from './room.js';
import { CHANGES } from './changelog.js';
import { LEVELS, SIGHT_MAX, TRAITS, cleanTraits, levelOf } from './traits.js';
import { barShowing, keepBarShrunk } from './addressbar.js';
import { hideTip } from './tips.js';
import qrcode from './vendor/qrcode.js';

const BUILD = document.querySelector('meta[name=build]')?.content || 'unknown'; // changes with every update
const $app = document.getElementById('app');
const store = {
  get(k) { try { return localStorage.getItem('super-ttt:' + k) ?? ''; } catch { return ''; } },
  set(k, v) { try { localStorage.setItem('super-ttt:' + k, v); } catch {} },
};

// el('button.btn', { onclick }, child, ...) builds DOM. Text is never parsed as HTML.
function el(spec, props = {}, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false));
  return e;
}

const TOAST_MS = 2400;
const toasts = []; // shown one after another, so none is lost
function toast(text) {
  if (toasts.includes(text) || toasts.length > 5) return;
  toasts.push(text);
  if (toasts.length === 1) nextToast();
}
function nextToast() {
  const e = document.getElementById('toast');
  if (!toasts.length) return;
  e.textContent = toasts[0];
  e.classList.add('show');
  setTimeout(() => {
    e.classList.remove('show');
    setTimeout(() => { toasts.shift(); nextToast(); }, 500);
  }, TOAST_MS);
}

// ---- Icons and marks -------------------------------------------------------
const icon = path => {
  const s = el('span.icon', { ariaHidden: 'true' });
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  return s;
};
const BOOK = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.300c-.7.4-1 .9-1 1.700M12 17v.01"/>';
const COPY = '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>';
const SIGNAL = '<path d="M2.5 9a14 14 0 0 1 19 0M6 12.8a9 9 0 0 1 12 0M9.3 16.4a4.2 4.2 0 0 1 5.4 0M12 20v.01"/>';
const CROSS = '<path d="M6 6l12 12M18 6L6 18"/>';
const DICE = '<rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M9 9v.01M15 9v.01M12 12v.01M9 15v.01M15 15v.01"/>';
const HOUSE = '<path d="M3.500 11.500 12 4l8.500 7.500M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>';
const GEAR = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>';
const ROBOT = '<path d="M12 8V4.500M9.500 13v1M14.500 13v1M2.500 12v3M21.500 12v3"/><rect x="5.500" y="8" width="13" height="11" rx="2.500"/>';
const HISTORY = '<path d="M3.500 12a8.500 8.500 0 1 0 2.800-6.300L3.500 8.200M3.500 3.500v4.700h4.700M12 7.500V12l3 2"/>';
const STOP = '<circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" rx=".5"/>';
const PEN = '<path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/>', CROWN = '<path d="M4 18h16M4.5 14.5 3 6.5l5 3.5 4-6 4 6 5-3.5-1.5 8z"/>';
const EXIT = '<path d="M14 4H6v16h8M11 12h10M17.5 8.5 21 12l-3.5 3.5"/>', BUG = '<path d="M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0zM4 8l4 2M20 8l-4 2M3.5 13H8M16 13h4.5M4 19l4-2M20 19l-4-2"/>';
// Words on wide screens, icons on phones.
const tool = (path, label, onclick, cls = '') => el('button.link.tool' + cls, { onclick, title: label, ariaLabel: label }, icon(path), el('span.word', {}, label));
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>', MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.500z"/>';


// X is 0 and O is 1. The strokes draw themselves when a mark first appears.
function mark(who, cls = '') {
  const s = el('span.mark.m' + who + cls, { ariaHidden: 'true' });
  s.innerHTML = '<svg viewBox="0 0 24 24">' + (who === 0
    ? '<path pathLength="1" d="M5.5 5.5l13 13"/><path pathLength="1" d="M18.5 5.5l-13 13"/>'
    : '<circle pathLength="1" cx="12" cy="12" r="7" transform="rotate(-90 12 12)"/>') + '</svg>';
  return s;
}
// The big board in miniature, for the home page and the result.
function miniature(boards, line, drawIn) {
  return el('.miniature', { ariaHidden: 'true' }, boards.map((b, i) => {
    const m = b === 0 || b === 1 ? mark(b, drawIn ? '.draw' : '') : null;
    m?.style.setProperty('--wait', i * 40 + 'ms');
    return el('span' + (b === DRAW ? '.void' : '') + (line?.includes(i) ? '.lit.w' + b : ''), {}, m);
  }));
}

// The home page's icon: a small game that plays itself. Tap a square to play X against it.
function playIcon() {
  let cells = [0, 1, null, 1, 0, 1, null, 1, 0], turn = 0, yours = false, over = true, timer;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const board = miniature(cells, [0, 4, 8], true), squares = [...board.children];
  const later = (ms, go) => { clearTimeout(timer); timer = setTimeout(() => board.isConnected && go(), ms); };
  const rest = ms => (still ? clearTimeout(timer) : later(ms, demo));
  const clear = () => {
    cells = Array(9).fill(null);
    turn = 0;
    over = false;
    for (const s of squares) {
      s.className = '';
      for (const m of s.children) { m.classList.add('gone'); setTimeout(() => m.remove(), 220); }
    }
  };
  const put = i => {
    cells[i] = turn;
    squares[i].append(mark(turn, '.draw'));
    const line = lineIn(cells);
    line?.forEach((c, n) => { squares[c].className = 'lit w' + turn; squares[c].style.setProperty('--pop', 200 + n * 90 + 'ms'); });
    over = !!line || !cells.includes(null);
    turn = 1 - turn;
  };
  // Takes a win, usually blocks one, and otherwise picks any open square.
  const pick = blocks => {
    const open = cells.flatMap((c, i) => (c === null ? [i] : []));
    const wins = who => open.find(i => lineIn(cells.map((c, j) => (j === i ? who : c))));
    return wins(turn) ?? (Math.random() < blocks ? wins(1 - turn) : null) ?? open[Math.floor(Math.random() * open.length)];
  };
  const step = () => { put(pick(.5)); over ? rest(2600) : later(620, step); };
  const demo = () => { yours = false; clear(); later(500, step); };
  board.classList.add('toy');
  board.onclick = e => {
    const i = squares.findIndex(s => s.contains(e.target));
    if (i < 0) return;
    if (!yours || over) { yours = true; clear(); }
    if (turn !== 0 || cells[i] !== null) return;
    put(i);
    if (over) return rest(3200);
    later(420, () => { put(pick(.85)); rest(over ? 3200 : 12000); });
  };
  // Leans toward the mouse or finger.
  const lean = (x, y) => { board.style.setProperty('--lean-x', x); board.style.setProperty('--lean-y', y); };
  board.onpointermove = board.onpointerdown = e => {
    const r = board.getBoundingClientRect();
    lean(((e.clientX - r.left) / r.width - .5).toFixed(2), ((e.clientY - r.top) / r.height - .5).toFixed(2));
  };
  board.onpointerleave = board.onpointercancel = () => lean(0, 0);
  rest(3200);
  return board;
}

// Full screen, where the browser allows it. iPhones don't; there, swipeTip helps instead.
// Opened from the Home Screen there are no browser bars, so no button either.
const ENTER_FULL = '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', LEAVE_FULL = '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>';
const fromHomeScreen = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isFull = () => !!(document.fullscreenElement ?? document.webkitFullscreenElement);
function paintFull(b) {
  b.replaceChildren(icon(isFull() ? LEAVE_FULL : ENTER_FULL));
  b.title = b.ariaLabel = t(isFull() ? 'leaveFull' : 'fullScreen');
}
for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, () => document.querySelectorAll('.full').forEach(paintFull));
async function toggleFull() {
  const d = document, page = d.documentElement;
  try { await (isFull() ? (d.exitFullscreen ?? d.webkitExitFullscreen).call(d) : (page.requestFullscreen ?? page.webkitRequestFullscreen).call(page)); } catch { /* the browser said no */ }
}
function fullButton() {
  const can = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  if (fromHomeScreen || !can || /iPhone|iPod/.test(navigator.userAgent)) return null;
  const b = el('button.link.iconbtn.full', { type: 'button', onclick: toggleFull });
  paintFull(b);
  return b;
}
const GLOBE = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5.5 5.5 5.5 12.5 0 18M12 3c-5.5 5.5-5.5 12.5 0 18"/>';
// Opens a short list of languages. Choosing one redraws the page in place.
function languageButton() {
  const box = el('.language');
  const close = () => { box.querySelector('.menu')?.remove(); b.ariaExpanded = 'false'; removeEventListener('pointerdown', outside, true); removeEventListener('keydown', escape); };
  const outside = e => { if (!box.contains(e.target)) close(); };
  const escape = e => { if (e.key === 'Escape') { close(); b.focus(); } };
  const b = el('button.link.iconbtn', { type: 'button', title: t('language'), ariaLabel: t('language'), ariaHasPopup: 'true', ariaExpanded: 'false', onclick: () => {
    if (box.querySelector('.menu')) return close();
    box.append(el('.menu', {}, Object.entries(LANGUAGES).map(([tag, name]) => el('button', { type: 'button', lang: tag, ariaPressed: String(tag === language()), onclick: () => {
      close();
      setLanguage(tag);
      if (state) {
        table?.closeTip?.();
        table = null;
        render();
      } else home();
    } }, name))));
    b.ariaExpanded = 'true';
    addEventListener('pointerdown', outside, true);
    addEventListener('keydown', escape);
  } }, icon(GLOBE));
  box.append(b);
  return box;
}
function themeButton() {
  const root = document.documentElement;
  const b = el('button.link.iconbtn', { type: 'button', onclick: () => {
    if (root.dataset.theme === 'light') delete root.dataset.theme; else root.dataset.theme = 'light';
    store.set('theme', root.dataset.theme ?? 'dark');
    paint();
  } });
  const paint = () => {
    const light = root.dataset.theme === 'light';
    b.replaceChildren(icon(light ? MOON : SUN));
    b.title = b.ariaLabel = t(light ? 'toDark' : 'toLight');
    document.querySelector('meta[name=theme-color]').content = light ? '#e9edf3' : '#36393f';
  };
  paint();
  return b;
}

// ---- Profile ---------------------------------------------------------------
const me = { name: cleanName(store.get('name')), avatar: store.get('avatar') };
const HUES = ['#2f59d9', '#a8390f', '#0d7a58', '#7a3fa8', '#8a5a00', '#a32f68'];

function paintAvatar(node, name, src, seed = 0) {
  const sig = name + '|' + src;
  if (node.sig === sig) return node;
  node.sig = sig;
  node.style.backgroundImage = src ? `url("${src}")` : '';
  node.style.backgroundColor = HUES[seed % HUES.length];
  node.textContent = src ? '' : [...(name || '?')][0].toUpperCase();
  return node;
}

async function shrinkPicture(file) { // center crop to 128 px so it is quick to share
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(img.naturalWidth, img.naturalHeight), size = 128;
    const c = el('canvas', { width: size, height: size }), x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, size, size);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

function profileFields(draft) {
  const av = el('.avatar');
  const clear = el('button.link.muted', { type: 'button', onclick: () => { draft.avatar = ''; paint(); } }, t('removePicture'));
  const paint = () => { paintAvatar(av, draft.name, draft.avatar); clear.hidden = !draft.avatar; };
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    if (!file.files[0]) return;
    try { draft.avatar = await shrinkPicture(file.files[0]); paint(); draft.changed?.(); } catch { toast(t('err_picture')); }
    file.value = '';
  } });
  const name = el('input.field', { value: draft.name, placeholder: t('namePlaceholder'), autocomplete: 'nickname', oninput: e => !e.isComposing && tidy(), oncompositionend: () => tidy() });
  name.setAttribute('aria-describedby', 'name-rule');
  const tidy = () => {
    const ok = cleanName(name.value);
    rule.classList.toggle('hit', ok !== name.value);
    if (ok !== name.value) name.value = ok;
    draft.name = ok;
    paint();
    draft.changed?.();
  };
  const rule = el('small', { id: 'name-rule' }, t('nameRule', { n: NAME_MAX }));
  paint();
  return el('div', {}, el('.me', {},
    el('button.pic', { type: 'button', ariaLabel: t('changePicture'), title: t('changePicture'), onclick: () => file.click() }, av),
    el('label', {}, t('yourName'), el('span.namebox', {}, name,
      el('button.reroll', { type: 'button', title: t('randomName'), ariaLabel: t('randomName'), onclick: () => { name.value = randomName(); tidy(); } }, icon(DICE))), rule), file), clear);
}
const saveMe = d => { me.name = d.name.trim(); me.avatar = d.avatar; for (const s of ['', mySlot]) { store.set('name' + s, me.name); store.set('avatar' + s, me.avatar); } };
const profile = () => ({ name: me.name, avatar: me.avatar });

function dialog(...kids) {
  const d = el('dialog', { onclose: () => d.remove(), onclick: e => { if (e.target === d) d.close(); } }, el('div', {}, kids.map(k => typeof k === 'function' ? k(() => d.close()) : k)));
  d.tabIndex = -1;
  document.body.append(d);
  d.showModal();
  d.focus({ preventScroll: true }); // otherwise the browser jumps to the first button, often at the bottom
  d.scrollTop = 0;
  return d;
}
function editProfile() {
  const draft = { ...me };
  dialog(el('h2', {}, t('profile')), profileFields(draft), close => el('.row', {},
    el('button.btn.primary', { onclick: () => { saveMe(draft); net?.send({ t: 'profile', ...profile() }); close(); } }, t('save')),
    el('button.btn', { onclick: close }, t('cancel'))));
}
function credit() {
  const [before, rest] = t('madeBy', { maker: '\u0000', claude: '\u0001' }).split('\u0000'), [mid, end] = rest.split('\u0001');
  return el('p.credit', {}, before, el('strong', {}, 'Nvertd'), mid, el('a', { href: 'https://claude.ai', target: '_blank', rel: 'noopener' }, 'Claude'), end);
}
function howTo() {
  dialog(el('h2', {}, t('howTo')), el('dl', {}, t('rules').map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
}

// The build number, wherever it shows, with the change log beside it.
const buildLine = (text = `build ${BUILD}`) => el('.build', {}, el('small.muted', {}, text),
  el('button.logbtn', { type: 'button', title: t('changeLog'), ariaLabel: t('changeLog'), onclick: e => { e.currentTarget.closest('dialog')?.close(); changeLog(); } }, icon(HISTORY)));
// A timeline: a date is written once, on the first change of its day, and a build on its first entry.
function changeLog() {
  const day = d => new Date(d + 'T12:00').toLocaleDateString(language(), { month: language() === 'en' ? 'short' : 'numeric', day: 'numeric', year: 'numeric' });
  let shown;
  dialog(el('h2', {}, t('changeLog')), el('ol.timeline', { tabIndex: 0 }, CHANGES.flatMap(({ date, items }) => items.map((x, i) => {
    const same = shown === (shown = x.build);
    return el('li', {}, el('.when', {}, !i && el('time', { dateTime: date }, day(date)), !same && el('small', {}, x.build)), el('span', {}, x[language()]));
  }))),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
}

// ---- Identity: survives reloads, but separate tabs are separate players -----
let mySlot = 'x';
async function myKey() {
  const make = slot => {
    let k = store.get('key' + slot);
    if (!k) store.set('key' + slot, k = crypto.randomUUID());
    return k;
  };
  const claim = slot => { mySlot = slot; return make(slot); };
  if (!navigator.locks) return claim(0);
  let hint = '';
  try { hint = sessionStorage.getItem('super-ttt:slot'); } catch {}
  for (const slot of [...new Set([hint || 0, 0, 1, 2, 3, 4, 5, 6, 7].map(Number))]) {
    const got = await new Promise(done => {
      navigator.locks.request('super-ttt-slot-' + slot, { ifAvailable: true }, lock => {
        done(!!lock);
        if (lock) return new Promise(() => {}); // held until this tab closes
      });
    });
    if (got) { try { sessionStorage.setItem('super-ttt:slot', slot); } catch {} return claim(slot); }
  }
  return crypto.randomUUID();
}
const keyReady = myKey();

// ---- Session ---------------------------------------------------------------
let net, state, avatars = {}, code = '', table;
const codeFromLink = () => (location.hash.slice(1).toUpperCase().match(/^[A-Z0-9]{5}$/) ?? [''])[0];
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

async function enter(room, create, debug) {
  if (!me.name) saveMe({ ...me, name: randomName() });
  code = room;
  Object.assign(trace, { lines: [], stage: 0, tries: 0, began: Date.now(), onChange: null });
  connecting();
  const key = await keyReady;
  if (code !== room) return;
  net?.close();
  net = connect({ code, key, create, debug, profile, onMessage, onStatus: s => { if (s === 'lost' && state) toast(t('reconnecting')); } });
}
// ---- Connection status and report ------------------------------------------
const inApp = () => (navigator.userAgent.match(/\b(Line|FBAN|FBAV|Instagram|MicroMessenger|Discord|Telegram)\b/i) ?? [])[1] ?? (/; wv\)/.test(navigator.userAgent) ? 'app webview' : 'none');
const reportText = () => [
  `Super Tic Tac Toe connection report`,
  `version ${VERSION}, build ${BUILD}, ${new Date().toISOString()}`,
  `room ${code}, ${state ? 'joined' : 'not joined, reached step ' + trace.stage + ' of 2'}, attempts ${trace.tries}`,
  `online ${navigator.onLine}, network ${navigator.connection?.type ?? navigator.connection?.effectiveType ?? 'unknown'}, in-app browser ${inApp()}`,
  navigator.userAgent, '', ...trace.lines].join('\n');
async function copyReport() {
  try { await navigator.clipboard.writeText(reportText()); toast(t('reportCopied')); } catch { prompt(t('copyReport'), reportText()); }
}
// Opens a new GitHub issue with the report filled in. The link is built when it is
// pressed, so it always holds the latest lines.
function issueUrl() {
  const role = !state ? 'joining' : state.you === state.host ? 'host' : 'player';
  const title = `Connection report: ${role}, room ${code}${state ? '' : `, stuck after step ${trace.stage} of 2`}`;
  const all = reportText().split('\n'), head = all.slice(0, 6);
  let log = all.slice(6);
  const build = () => `https://github.com/${REPORT_REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent('```\n' + [...head, ...log].join('\n') + '\n```\n')}`;
  while (build().length > 7500 && log.length > 1) log = ['(older lines left out)', ...log.slice(log[0].startsWith('(older') ? 2 : 1)]; // GitHub refuses longer addresses
  return build();
}
const sendButton = cls => {
  const a = el('a.btn' + cls, { href: '#', target: '_blank', rel: 'noopener' }, t('sendReport'));
  const fresh = () => { a.href = issueUrl(); };
  a.addEventListener('click', fresh);
  a.addEventListener('auxclick', fresh);
  return a;
};
function connInfo() {
  dialog(el('h2', {}, t('connInfo')), el('p', {}, t('connIntro')), el('pre.log', { tabIndex: 0 }, reportText()), el('p.muted', {}, t('reportNote')),
    close => el('.row', {}, sendButton('.primary'), el('button.btn', { onclick: copyReport }, t('copyReport')), el('button.btn', { onclick: close }, t('close'))));
}
function connecting() {
  const began = Date.now(), steps = ['stepServer', 'stepJoin'].map(k => el('li', {}, t(k)));
  const why = el('p.why', { role: 'status' }), tries = el('p.muted'), log = el('pre.log', { tabIndex: 0 });
  const more = el('details', {}, el('summary', {}, t('details')), log);
  const copy = el('button.btn', { onclick: copyReport }, t('copyReport')), send = sendButton('.primary'), privacy = el('small.muted', {}, t('reportNote'));
  screen(el('.home', {}, el('div.homebox', {}, el('h2', {}, t('connecting')), el('ol.steps', {}, steps), why, tries, more,
    el('.row', {}, send, copy, el('button.btn', { onclick: () => quit() }, t('cancel'))), privacy, buildLine(`v${VERSION} \u00b7 ${BUILD}`))));
  let best = 0; // the furthest any attempt got says most about the cause
  const paint = () => {
    if (!log.isConnected) { clearInterval(tick); trace.onChange = null; return; }
    best = Math.max(best, trace.stage);
    steps.forEach((s, i) => { s.className = i < trace.stage ? 'done' : i === trace.stage ? 'now' : ''; });
    const slow = Date.now() - began > 8000 || trace.tries > 1;
    for (const e of [why, tries, more, copy, send, privacy]) e.hidden = !slow;
    if (!slow) return;
    why.textContent = t('slow') + ' ' + t(best ? 'whyRoom' : 'whyServer');
    tries.textContent = t('attempt', { n: Math.max(1, trace.tries) });
    if (log.textContent !== trace.lines.join('\n')) log.textContent = trace.lines.join('\n');
  };
  const tick = setInterval(paint, 1000);
  trace.onChange = () => queueMicrotask(paint);
  paint();
}
function onMessage(msg) {
  if (msg.t === 'error') {
    if (msg.code === 'taken') return enter(newCode(), true, wantDebug);
    if (['missing', 'removed'].includes(msg.code) && store.get('last' + mySlot) === code) store.set('last' + mySlot, '');
    return quit(t('err_' + msg.code));
  }
  if (msg.t === 'notice') return toast(t('notice_' + msg.code, { name: msg.name }));
  if (msg.t === 'log') return showLogs(msg.entries);
  if (msg.t === 'avatars') avatars = msg.avatars;
  if (msg.t === 'state') {
    if (!state) { history.replaceState(null, '', '#' + code); store.set('room' + mySlot, code); store.set('last' + mySlot, code); if (msg.debug) net.send({ t: 'note', text: device() }); }
    state = msg;
    keepChosen();
    store.set('lastAt' + mySlot, Date.now());
  }
  if (state) render();
}
// The way back to a room lasts this long after leaving it.
const BACK_MS = 10 * 60 * 1000;
addEventListener('pagehide', () => { if (state) store.set('lastAt' + mySlot, Date.now()); });
const alone = () => !state.players.some(p => p.online && !p.bot && p.id !== state.you);
function quit(error) {
  if (state) {
    store.set('lastAt' + mySlot, Date.now());
    if (alone()) store.set('last' + mySlot, ''); // nobody is left to go back to
    if (!error) net?.send({ t: 'leave' }); // so the room knows it wasn't a lost connection
  }
  net?.close();
  net = state = table = null;
  avatars = {};
  code = '';
  store.set('room' + mySlot, '');
  history.replaceState(null, '', location.pathname + location.search);
  home(error);
}
// Everything about this game in one place. Ending and leaving still ask first.
// It closes by itself when the border has drained.
const SETTINGS_MS = 3250;
const settingsButton = () => el('button.link.iconbtn', { type: 'button', title: t('settings'), ariaLabel: t('settings'), onclick: settings }, icon(GEAR));
function settings() {
  const option = (path, label, run, cls = '') => close => el('button.btn.option' + cls, { type: 'button', onclick: () => { close(); run(); } }, icon(path), label);
  const d = dialog(el('h2', {}, t('settings')), close => el('.options', {},
    option(SIGNAL, t('connInfo'), connInfo)(close),
    state.you === state.host && state.game?.phase === 'play' && option(STOP, t('endGame'), endGame)(close),
    option(EXIT, t('leave'), leave, '.danger')(close)),
    buildLine(),
    close => el('.row', {}, el('button.btn.primary', { onclick: close }, t('close'))));
  const ring = el('span.countdown', { ariaHidden: 'true' });
  ring.innerHTML = '<svg><rect pathLength="1"/></svg>';
  ring.style.setProperty('--ms', SETTINGS_MS + 'ms');
  d.append(ring);
  const timer = setTimeout(() => d.close(), SETTINGS_MS);
  d.addEventListener('close', () => clearTimeout(timer));
}
function endGame() {
  dialog(el('h2', {}, t('endSure')), el('p', {}, t('endText')), close => el('.row', {},
    el('button.btn.primary.first', { onclick: close }, t('keepPlaying')), el('button.btn.danger', { onclick: () => { close(); net?.send({ t: 'lobby' }); } }, t('endGame'))))
    .querySelector('.first').focus({ preventScroll: true }); // Enter keeps playing
}
function leave() {
  dialog(el('h2', {}, t('leaveSure')), el('p', {}, t(alone() ? 'leaveLast' : 'leaveText')), close => el('.row', {},
    el('button.btn.primary.first', { onclick: close }, t('stay')), el('button.btn.danger', { onclick: () => { close(); quit(); } }, t('leave'))))
    .querySelector('.first').focus({ preventScroll: true }); // Enter stays
}
async function copyCode() {
  try { await navigator.clipboard.writeText(code); toast(t('codeCopied')); } catch { prompt(t('copyCode'), code); }
}
async function copyLink() {
  try { await navigator.clipboard.writeText(location.href); toast(t('copied')); } catch { prompt(t('copyLink'), location.href); }
}

// ---- Debug mode ------------------------------------------------------------
let wantDebug = false;
const device = () => `device ${innerWidth}x${innerHeight} ${navigator.userAgent}`;
const report = text => { if (state?.debug) net?.send({ t: 'note', text: 'error ' + text }); };
addEventListener('error', e => report(`${e.message} ${(e.filename || '').split('/').pop()}:${e.lineno}`));
addEventListener('unhandledrejection', e => report(String(e.reason)));

function debugSetting() {
  const info = el('p.info', { id: 'debug-info', hidden: true }, t('debugInfo'));
  const more = el('button.infobtn', { type: 'button', title: t('debugWhat'), ariaLabel: t('debugWhat'), ariaExpanded: 'false', onclick: () => {
    info.hidden = !info.hidden;
    more.ariaExpanded = String(!info.hidden);
  } }, 'i');
  more.setAttribute('aria-controls', 'debug-info');
  const box = el('input', { type: 'checkbox', checked: wantDebug, onchange: () => { wantDebug = box.checked; } });
  box.setAttribute('role', 'switch');
  return el('.setting', {}, el('.settingrow', {}, el('label', {}, box, el('span', {}, t('debug'))), more), info);
}
// The debug page: every entry, newest first. Those chosen are saved or downloaded as one file.
function showLogs(entries) {
  if (!entries?.length) return;
  const list = entries.toReversed(), chosen = new Set([list[0]]);
  const boxes = list.map(e => el('input', { type: 'checkbox', checked: chosen.has(e), onchange: ev => { if (ev.target.checked) chosen.add(e); else chosen.delete(e); paint(); } }));
  const all = el('input', { type: 'checkbox', onchange: () => { list.forEach((e, i) => { boxes[i].checked = all.checked; if (all.checked) chosen.add(e); else chosen.delete(e); }); paint(); } });
  const save = el('a.btn.primary', { target: '_blank', rel: 'noopener' }), get = el('a.btn', {}, t('logDownload')), long = el('p.muted', { hidden: true }, t('logLong'));
  const paint = () => {
    const picked = list.filter(e => chosen.has(e));
    all.checked = picked.length === list.length;
    all.indeterminate = picked.length > 0 && !all.checked;
    URL.revokeObjectURL(get.href);
    for (const a of [save, get]) { a.removeAttribute('href'); a.ariaDisabled = String(!picked.length); }
    long.hidden = true;
    save.textContent = t('logSave');
    if (!picked.length) return;
    const file = logFile(picked, { title: t('title'), code, backend: 'cloudflare', build: BUILD, connections: trace.lines });
    const github = githubLink(file, REPORT_REPO, LOG_BRANCH);
    save.href = github.href;
    save.textContent = t(github.fits ? 'logSave' : 'logUpload');
    long.hidden = github.fits;
    get.href = URL.createObjectURL(new Blob([file.text], { type: 'text/plain' }));
    get.download = file.name;
  };
  paint();
  dialog(el('h2', {}, t('getLog')), el('p.muted', {}, t('logIntro')),
    el('.logs', {}, el('.logpick', {}, list.length > 1 && el('label.all', {}, all, t('logAll')), el('.loglist', {}, list.map((e, i) => el('label', {}, boxes[i], entryName(e))))),
      el('.logview', {}, el('small.muted', {}, t('logLatest', { name: entryName(list[0]) })), el('pre.log', { tabIndex: 0 }, list[0].lines.join('\n')))),
    long, close => el('.row', {}, save, get, el('button.btn', { onclick: close }, t('close')))).classList.add('debugpage');
}
const debugTools = () => !state.debug ? null : state.you === state.host
  ? tool(BUG, t('getLog'), () => net.send({ t: 'log' }), '.debugtag')
  : el('span.debugtag', { title: t('debugInfo') }, t('debugOn'));

// White on the dark theme, black on the light one, with a quiet border around it.
function qr() {
  const q = qrcode(0, 'M');
  q.addData(location.href);
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  const box = el('.qr', { role: 'img', ariaLabel: t('qrLabel', { code }) });
  box.innerHTML = `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
  return box;
}

const screen = node => { hideTip(); table?.closeTip?.(); table = null; $app.replaceChildren(node); keepBarShrunk(node.matches('.game')); };

// ---- Home ------------------------------------------------------------------
// Takes the button away once its time is up or everyone has left the room.
function watchBack(button, room, until, gone) {
  let empty = 0;
  const check = async () => {
    if (!button.isConnected) return;
    const here = Date.now() < until && !document.hidden ? await playersHere(room) : null; // null: could not tell
    if (!button.isConnected) return;
    empty = here === 0 ? empty + 1 : 0;
    // Asked twice, because players who only lost their connection are back within seconds.
    if (Date.now() >= until || empty > 1) {
      if (store.get('last' + mySlot) === room) store.set('last' + mySlot, '');
      button.remove();
      return gone();
    }
    setTimeout(check, Math.min(empty ? 3000 : 5000, Math.max(0, until - Date.now())));
  };
  check();
}
function home(error) {
  const invited = codeFromLink(), until = Number(store.get('lastAt' + mySlot)) + BACK_MS;
  if (Date.now() >= until) store.set('last' + mySlot, '');
  const last = store.get('last' + mySlot);
  const back = last && !invited && el('button.btn.primary', { onclick: () => enter(last, false) }, t('backTo', { code: last }));
  const create = el('button.btn' + (back ? '' : '.primary'), { onclick: () => enter(newCode(), true, wantDebug) }, t('createRoom'));
  const err = el('p.error', { role: 'alert', hidden: !error }, error || '');
  const draft = { ...me, changed: () => saveMe(draft) };
  const field = el('input.field', { maxLength: 5, placeholder: t('roomCode'), ariaLabel: t('roomCode'), autocomplete: 'off', spellcheck: false });
  const join = e => {
    e.preventDefault();
    const c = field.value.trim().toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(c)) return enter(c, false);
    err.textContent = t('err_code');
    err.hidden = false;
  };
  screen(el('.home.start', {}, el('.corner.left', {}, el('a.link.iconbtn', { href: GAMES_URL, title: t('allGames'), ariaLabel: t('allGames') }, icon(HOUSE))),
    el('.corner', {}, fullButton(), languageButton(), themeButton()), el('div.homebox.split', {},
    el('.brand', {}, playIcon(), el('h1', {}, t('title')), credit(), el('p', {}, t('tagline'))),
    el('.setup', {}, profileFields(draft), err,
    el('.actions', {},
      back,
      invited
        ? el('button.btn.primary', { onclick: () => enter(invited, false) }, t('joinRoom', { code: invited }))
        : [create, debugSetting(),
           el('form.joinrow', { onsubmit: join }, field, el('button.btn', {}, t('join')))],
      el('button.btn', { onclick: howTo }, t('howTo'))), buildLine()))));
  if (back) watchBack(back, last, until, () => create.classList.add('primary'));
}

// ---- Lobby -----------------------------------------------------------------
const nameOf = id => state.players.find(p => p.id === id)?.name ?? '';
const seedOf = id => Number(id.slice(1)) - 1;
const BOT_PICTURE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="13" y="18" width="22" height="16" rx="5"/><path d="M24 18v-5M20 25v2M28 25v2M10 24v5M38 24v5"/><circle cx="24" cy="11.5" r="1.6" fill="#fff"/></svg>');
const botHere = () => state.players.find(p => p.bot);
const pictureOf = id => (botHere()?.id === id ? BOT_PICTURE : avatars[id]);
const face = id => paintAvatar(el('.avatar'), nameOf(id), pictureOf(id), seedOf(id));

// The host chooses who starts; the other player only sees the current choice.
function firstPicker(host) {
  const label = id => {
    const i = state.players.findIndex(p => p.id === id);
    return i < 0 ? [icon(DICE), t('random')] : [mark(i), el('span.who.w' + i, {}, state.players[i].name)];
  };
  const pick = state.pick ?? null, [a, b] = state.players;
  if (!host) return el('.first-shown', {}, el('span.muted', {}, t('goesFirst')), el('span.choice', {}, label(pick)));
  const option = id => el('button', { type: 'button', ariaPressed: String(pick === id), onclick: () => net.send({ t: 'first', id }) }, label(id));
  return el('.first-pick', {}, el('p.muted', {}, t('goesFirst')), el('.segment', { role: 'group', ariaLabel: t('goesFirst') }, option(a.id), option(null), option(b.id)));
}

// Five notches that are presets of the traits under "Advanced". The level applies
// as it moves, a single trait on release.
const lastTraits = () => { try { return cleanTraits(JSON.parse(store.get('traits'))); } catch { return LEVELS[3]; } };
// Only the host sets traits, so what they chose here wins over older news from the room.
let chosen = null;
const keepChosen = () => {
  const bot = botHere();
  if (bot && chosen?.id === code + bot.id && state.you === state.host) bot.traits = { ...chosen.traits };
  else chosen = null;
};
let advanced = false, sliding = false; // sliding: the page isn't rebuilt under a finger
addEventListener('pointerdown', e => { sliding = !!e.target.closest?.('.level input'); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => setTimeout(() => { // after the slider's own change event
  if (!sliding) return;
  sliding = false;
  if (state && !state.game) render();
}));

function levelPicker(bot) {
  let traits = { ...bot.traits };
  const hold = () => { chosen = { id: code + bot.id, traits: { ...traits } }; keepChosen(); show(); };
  const range = (id, [min, max], oninput) => el('input', { type: 'range', id, min, max, step: 1, oninput, onchange: save });
  const shown = el('b'), main = range('level', [1, 5], () => { traits = { ...LEVELS[main.value] }; hold(); save(); });
  main.onchange = null;
  main.onclick = () => { if (!levelOf(traits)) main.oninput(); }; // back from custom to the notch it rests on
  const fill = i => i.style.setProperty('--at', (i.value - i.min) / (i.max - i.min)); // colored up to the thumb
  const rows = Object.entries(TRAITS).map(([k, limits]) => {
    const value = el('b'), input = range('trait-' + k, limits, () => { traits[k] = Number(input.value); hold(); });
    return { k, value, input, row: el('label.trait', {}, el('span.muted', {}, t(k)), value, input) };
  });
  function show() {
    const level = levelOf(traits);
    if (level) store.set('level', level);
    main.value = level || Number(store.get('level')) || 3;
    main.classList.toggle('custom', !level);
    fill(main);
    shown.textContent = level ? level + ' / 5' : t('custom');
    main.setAttribute('aria-valuetext', shown.textContent);
    for (const { k, value, input } of rows) {
      input.value = traits[k];
      fill(input);
      value.textContent = k !== 'sight' ? traits[k] + '%' : traits[k] === SIGHT_MAX ? t('most') : traits[k];
      input.setAttribute('aria-valuetext', value.textContent);
    }
  }
  function save() {
    store.set('traits', JSON.stringify(traits));
    net.send({ t: 'traits', traits });
  }
  show();
  const more = el('.more', { inert: !advanced }, el('div', {}, rows.map(r => r.row)));
  const toggle = el('button.link.toggle', { type: 'button', id: 'advanced', ariaExpanded: String(advanced), onclick: () => {
    advanced = !advanced;
    toggle.ariaExpanded = String(advanced);
    more.inert = !advanced;
  } }, t('advanced'), icon('<path d="M6 9l6 6 6-6"/>'));
  return el('.level', {}, el('label.trait', {}, el('span.muted', {}, t('botLevel')), shown, main,
    el('span.notches', { ariaHidden: 'true' }, [1, 2, 3, 4, 5].map(() => el('i')))), toggle, more);
}

function lobby() {
  if (sliding && document.querySelector('.lobby')) return;
  const focused = document.activeElement?.closest?.('.level') && document.activeElement.id;
  const host = state.you === state.host, online = state.players.filter(p => p.online).length;
  const act = (path, label, onclick) => el('button.act', { type: 'button', title: label, ariaLabel: label, onclick }, icon(path));
  const rows = state.players.map((p, i) => el('li' + (p.online ? '' : '.gone'), {}, face(p.id), el('span.who.w' + i, {}, p.name), mark(i),
    p.id === state.host && el('span.crown', { title: t('host'), role: 'img', ariaLabel: t('host') }, icon(CROWN)),
    p.bot && el('small.muted', {}, t('bot')),
    !p.online && el('small.muted', {}, t('offline')),
    p.id === state.you ? act(PEN, t('editProfile'), editProfile)
      : host && act(CROSS, t('removePlayer', { name: p.name }), () => net.send({ t: 'kick', id: p.id }))));
  while (rows.length < PLAYERS) rows.push(el('li.empty', {}, el('.avatar'), el('span.who', {}, t('openSeat')),
    host && el('button.btn.addbot', { type: 'button', onclick: () => net.send({ t: 'addbot', traits: lastTraits() }) }, icon(ROBOT), t('addBot'))));
  const exit = el('button.link.iconbtn', { type: 'button', title: t('leave'), ariaLabel: t('leave'), onclick: leave }, icon(EXIT));
  screen(el('.home.lobby', {}, el('.corner.left', {}, exit), el('.corner', {}, debugTools(),
    el('button.btn.howto', { type: 'button', onclick: howTo }, t('howTo')),
    settingsButton(), fullButton(), languageButton(), themeButton()), el('div.homebox', {},
    el('.share', {},
      el('button.qrbtn', { type: 'button', title: t('copyLink'), ariaLabel: t('copyLink'), onclick: copyLink }, qr(), el('small.muted', {}, t('clickCopy'))),
      el('.coderow', {}, el('h1', {}, code), el('button.iconbtn', { type: 'button', title: t('copyCode'), ariaLabel: t('copyCode'), onclick: copyCode }, icon(COPY)))),
    el('ul.roster', {}, rows),
    host && botHere() && levelPicker(botHere()),
    online === PLAYERS && firstPicker(host),
    host && el('button.btn.primary', { disabled: online < PLAYERS, onclick: () => net.send({ t: 'start' }) }, t('start')),
    online < PLAYERS ? el('p.muted', {}, t('needPlayers')) : !host && el('p.muted', {}, t('waitHost', { name: nameOf(state.host) })))));
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true }); // arrow keys keep working
}

// ---- Table: built once per game, then updated in place so marks can animate -
function buildTable(g) {
  const T = { no: g.no, minis: [], people: [], fresh: g.last !== null }; // fresh: joined midway, so nothing animates
  T.frame = el('.frame', { ariaHidden: 'true' });
  T.board = el('.board', {}, T.frame, g.cells.map((_, b) => {
    const cells = g.cells[b].map((_, c) => el('button.cell', { type: 'button', onclick: () => net.send({ t: 'play', no: g.no, b, c }) }));
    const root = el('.mini', { role: 'group' }, cells);
    T.minis.push({ root, cells });
    return root;
  }));
  T.people = g.seats.map((id, i) => {
    const P = { id, avatar: el('.avatar'), name: el('.name.w' + i) };
    P.root = el('.person' + (id === state.you ? '.me-side' : '.their-side'), {}, el('.pbox', {}, P.avatar, el('.who2', {}, P.name, mark(i))));
    return P;
  });
  T.status = el('.status', { role: 'status' });
  T.view = el('.game', {},
    el('header.top', {}, T.debug = el('span'), tool(BOOK, t('rulesShort'), howTo), settingsButton(), fullButton(), languageButton(), themeButton()),
    el('.table', {}, T.people.map(P => P.root), T.status, T.board));
  screen(T.view);
  if (barShowing()) T.closeTip = swipeTip();
  return T;
}
const SWIPE = '<svg viewBox="0 0 96 120"><path class="trail" pathLength="1" d="M42 92V22"/><path class="tipend" d="M30 32 42 20l12 12"/><g class="hand"><path d="M36 78V50a6 6 0 0 1 12 0v18l17 4.500a8 8 0 0 1 5.800 9.300L67.500 97a10 10 0 0 1-9.800 8H45a12 12 0 0 1-9.600-4.800L24.500 86a5.500 5.500 0 0 1 8.200-7.300z"/></g></svg>';
// On iPhones only a finger can shrink the address bar. This asks for that swipe when the table opens
// with the bar showing. The swipe goes through to the page, and the window leaves as it starts.
const SWIPE_MS = 4000, SWIPED = 10; // ms, px
function swipeTip() {
  const ring = el('span.countdown', { ariaHidden: 'true' }), hand = el('.swipehand', { ariaHidden: 'true' });
  ring.innerHTML = '<svg><rect pathLength="1"/></svg>';
  ring.style.setProperty('--ms', SWIPE_MS + 'ms');
  hand.innerHTML = SWIPE;
  const tip = el('.swipetip', { role: 'status' }, el('.swipebox', {}, hand, el('h2', {}, t('swipeUp')), el('p.muted', {}, t('swipeWhy')), ring));
  const listening = new AbortController(), { signal } = listening, top = scrollY;
  let touching = false, startY = 0;
  const leave = () => { tip.style.pointerEvents = 'none'; setTimeout(() => tip.remove(), 200); };
  const close = () => {
    if (signal.aborted) return;
    listening.abort();
    clearTimeout(timer);
    tip.classList.add('gone');
    // It must stay under the finger until that lifts. Otherwise the page never hears that it did,
    // and the swipe can land on the table below instead of the page.
    if (!touching) leave();
  };
  const timer = setTimeout(close, SWIPE_MS);
  tip.addEventListener('touchstart', e => { touching = true; startY = e.touches[0].clientY; }, { passive: true });
  tip.addEventListener('touchmove', e => { if (startY - e.touches[0].clientY > SWIPED) close(); }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) tip.addEventListener(type, e => {
    touching = e.touches.length > 0;
    if (signal.aborted && !touching) leave();
  }, { passive: true });
  addEventListener('scroll', () => { if (scrollY - top > SWIPED) close(); }, { signal, passive: true });
  addEventListener('resize', () => { if (!barShowing()) close(); }, { signal });
  document.body.append(tip);
  return close;
}

// The host can end the wait. It goes away by itself when the other player is back.
function askHost(T, gone) {
  clearTimeout(T.asking);
  if (!gone || state.you !== state.host) {
    T.ask?.remove();
    T.ask = null;
    return;
  }
  if (T.ask) return;
  T.asking = setTimeout(() => { // a quick reload should not flash it
    if (table !== T) return;
    T.ask = el('.ask', { role: 'alertdialog', ariaLabel: t('waitTitle') }, el('h2', {}, t('waitTitle')),
      el('.waitfor', {}, face(gone), el('span.pname.w' + state.game.seats.indexOf(gone), {}, nameOf(gone))), el('p.muted', {}, t('waitText')),
      el('button.btn.danger', { onclick: () => net.send({ t: 'lobby' }) }, t('backToRoom')));
    T.view.append(T.ask);
  }, 1500);
}

function drawTable() {
  const g = state.game;
  if (table?.no !== g.no) table = buildTable(g);
  const T = table, over = g.phase === 'over', me = g.seats.indexOf(state.you);
  const gone = g.seats.find(id => !state.players.find(p => p.id === id)?.online), missing = !over && gone ? nameOf(gone) : '';
  const myTurn = !over && !missing && g.turn === me;

  T.people.forEach((P, i) => {
    paintAvatar(P.avatar, nameOf(P.id), pictureOf(P.id), seedOf(P.id));
    P.name.textContent = nameOf(P.id);
    P.root.classList.toggle('turn', !over && g.turn === i);
    P.root.classList.toggle('away', !state.players.find(p => p.id === P.id)?.online);
  });

  T.minis.forEach(({ root, cells }, b) => {
    const won = g.boards[b], open = canPlay(g, b);
    root.className = 'mini' + (open && myTurn ? ' open' : '') + (won === null ? '' : won === DRAW ? ' void' : ' won w' + won) + (g.line?.includes(b) ? ' lit' : '');
    root.setAttribute('aria-label', t('board', { b: b + 1 }) + (won === null ? '' : ', ' + (won === DRAW ? t('drawn') : t('wonBy', { a: 'XO'[won] }))));
    if ((won === 0 || won === 1) && !root.big) root.append(root.big = mark(won, '.big' + (T.fresh ? '' : '.draw')));
    cells.forEach((cell, c) => {
      const who = g.cells[b][c];
      if (who !== null && !cell.firstChild) cell.append(mark(who, T.fresh ? '' : '.draw'));
      const can = myTurn && open && who === null;
      cell.className = 'cell' + (can ? ' pick g' + me : '') + (g.last?.[0] === b && g.last[1] === c ? ' last w' + who : '');
      cell.disabled = !can;
      cell.setAttribute('aria-label', t('square', { b: b + 1, c: c + 1 }) + (who === null ? '' : ', ' + 'XO'[who]));
    });
  });
  T.fresh = false;

  // One frame slides to the board that must be played, and opens up for a free choice.
  T.frame.className = 'frame' + (over ? ' off' : myTurn ? ' pick' : '') + (g.next === null ? ' all' : '');
  T.frame.style.setProperty('--col', g.next === null ? 0 : g.next % 3);
  T.frame.style.setProperty('--row', g.next === null ? 0 : Math.floor(g.next / 3));

  const small = text => el('small', {}, text);
  T.debug.replaceChildren(debugTools() ?? '');
  T.status.replaceChildren(...(over ? [el('button.btn', { onclick: () => { T.hide = false; T.result.hidden = false; } }, t('result'))]
    : missing ? [t('waitRejoin', { name: missing })]
    : myTurn ? [t('yourTurn'), small(t(g.next === null ? 'anywhere' : 'inFrame'))]
    : [t('turnOf', { name: nameOf(g.seats[g.turn]) }), small(t(g.next === null ? 'theyAnywhere' : 'theyFrame'))]));
  askHost(T, missing && gone);

  const seen = !!T.result; // only the first showing is animated
  T.result?.remove();
  T.result = null;
  if (!over) return;
  const host = state.you === state.host, both = state.players.filter(p => p.online).length === PLAYERS;
  T.result = el('.veil' + (seen ? '.seen' : ''), { hidden: !!T.hide }, el('.result', { role: 'dialog', ariaLabel: t('result') },
    miniature(g.boards, g.line, !seen),
    el('div', {}, el('h2', {}, g.winner === null ? t('draw') : g.winner === me ? t('youWin') : t('wins', { name: nameOf(g.seats[g.winner]) })),
      g.winner === null && el('p.muted', {}, t('drawWhy'))),
    host ? el('.row', {}, el('button.btn.primary', { disabled: !both, onclick: () => net.send({ t: 'start' }) }, t('again')), el('button.btn', { onclick: () => net.send({ t: 'lobby' }) }, t('backToRoom')),
      state.debug && el('button.btn.withicon', { onclick: () => net.send({ t: 'log' }) }, icon(BUG), t('getLog')))
      : el('p.muted', {}, t('waitAgain')),
    el('.row', {}, el('button.link', { onclick: () => { T.hide = true; T.result.hidden = true; } }, t('seeBoard')), !host && el('button.link', { onclick: leave }, t('leave')))));
  T.view.append(T.result);
}

// The bot thinks in the host's browser, in a worker so the page stays smooth.
let brain, thinking = null;
function runBot() {
  const g = state?.game, bot = botHere();
  if (!g || !bot || state.you !== state.host || g.phase !== 'play' || g.seats[g.turn] !== bot.id) { thinking = null; return; }
  const id = code + ':' + g.no + ':' + g.cells.flat().filter(x => x !== null).length;
  if (thinking === id) return;
  thinking = id;
  if (!brain) {
    brain = new Worker(new URL('./bot.js?v=' + BUILD, import.meta.url), { type: 'module' });
    brain.onmessage = ({ data }) => {
      if (data.id !== thinking) return; // the game has moved on
      thinking = null; // if this gets lost, the next update asks again
      net?.send({ t: 'bot', no: state.game.no, b: data.b, c: data.c });
    };
  }
  brain.postMessage({ id, game: g, traits: bot.traits, mood: bot.mood });
}

function render() {
  runBot();
  if (state.game) drawTable();
  else lobby();
}

// Reloading mid-game drops you straight back into your seat.
keyReady.then(() => {
  if (store.get('name' + mySlot)) Object.assign(me, { name: cleanName(store.get('name' + mySlot)), avatar: store.get('avatar' + mySlot) });
  if (!me.name) saveMe({ ...me, name: randomName() }); // kept until they change it
  const link = codeFromLink();
  if (link && store.get('room' + mySlot) === link) enter(link, false);
  else home();
});
addEventListener('hashchange', () => { const c = codeFromLink(); if (c && c !== code) { net?.close(); net = state = null; home(); } });
