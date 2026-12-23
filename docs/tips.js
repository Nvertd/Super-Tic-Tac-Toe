// Labels for icons under the mouse. The browser's own ones take a second or so to appear and ignore
// the page's theme, so this shows the same "title" texts sooner, in the page's colors.
const DELAY = 80; // ms, so that passing over a button doesn't flash its label
let over = null, text = '', timer, tip;

// While the mouse is on it, the title is kept here, or the browser would show its own as well.
function take() {
  if (!over?.title) return;
  text = over.title;
  over.removeAttribute('title');
}
export function hideTip() {
  clearTimeout(timer);
  tip?.remove();
  tip = null;
}
function leave() {
  hideTip();
  if (over && !over.title) over.title = text;
  over = null;
}
function show() {
  if (!over?.isConnected || over.innerText.trim() === text) return; // it already says so itself
  hideTip();
  tip = document.createElement('div');
  tip.className = 'tip';
  tip.textContent = text;
  tip.ariaHidden = 'true'; // the button has its own label
  document.body.append(tip);
  if (tip.showPopover) { tip.popover = 'manual'; tip.showPopover(); } // above open windows too
  const at = over.getBoundingClientRect(), me = tip.getBoundingClientRect(), gap = 6, edge = 8;
  const below = at.bottom + gap + me.height + edge <= innerHeight;
  tip.style.left = Math.max(edge, Math.min(innerWidth - me.width - edge, at.left + (at.width - me.width) / 2)) + 'px';
  tip.style.top = (below ? at.bottom + gap : at.top - gap - me.height) + 'px';
}

addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || over?.contains(e.target)) return;
  leave();
  over = e.target.closest?.('[title]') ?? null;
  if (!over) return;
  take();
  timer = setTimeout(show, DELAY);
});
document.documentElement.addEventListener('pointerleave', leave);
addEventListener('pointerdown', hideTip, true);
addEventListener('click', take); // a click can change the label
addEventListener('scroll', hideTip, { capture: true, passive: true });
