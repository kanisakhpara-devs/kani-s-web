// drag the stickers around; a plain click still opens the project
const hero = document.querySelector('.hero');
let z = 1;
document.querySelectorAll('.sticker').forEach(s => {
 let x = 0, y = 0, from = null, moved = false;
 s.draggable = s.firstElementChild.draggable = false;
 s.onpointerdown = e => {
  if (e.button) return;
  const h = hero.getBoundingClientRect(), r = s.getBoundingClientRect();
  from = {px: e.clientX, py: e.clientY, x, y, l: h.left - r.left, r: h.right - r.right, t: h.top - r.top, b: h.bottom - r.bottom};
  moved = false; s.style.zIndex = z++;
  s.setPointerCapture(e.pointerId); // grab at once, or a fast drag leaves the sticker behind
 };
 s.onpointermove = e => {
  if (!from) return;
  const dx = e.clientX - from.px, dy = e.clientY - from.py;
  if (!moved && Math.hypot(dx, dy) < 6) return;
  moved = true;
  x = from.x + Math.min(from.r, Math.max(from.l, dx)); y = from.y + Math.min(from.b, Math.max(from.t, dy)); // stay on the blue
  s.style.setProperty('--x', x + 'px'); s.style.setProperty('--y', y + 'px');
 };
 s.onpointerup = s.onpointercancel = () => { from = null; };
 s.onclick = e => { if (moved) e.preventDefault(); moved = false; };
 let width = innerWidth;
 addEventListener('resize', () => { // a new screen size puts stickers back, but a phone's address bar hiding doesn't
  if (innerWidth === width) return;
  width = innerWidth; x = y = 0;
  s.style.removeProperty('--x'); s.style.removeProperty('--y');
 });
});
