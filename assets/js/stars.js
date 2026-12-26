// Three layers of faint stars that slide at different speeds as you move, so the sky has depth.
const sky = document.querySelector('#stars'), pen = sky.getContext('2d');
const scroller = document.querySelector('#view');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let n = 11;
const rand = () => (n = n * 16807 % 2147483647) / 2147483647;
const dots = Array.from({length: 260}, (_, i) => ({x: rand(), y: rand(), depth: [.06, .16, .32][i % 3], r: [.6, .9, 1.4][i % 3]}));
let queued = false;
function paint() {
 queued = false;
 const w = innerWidth, h = innerHeight, scale = devicePixelRatio || 1;
 if (sky.width !== Math.round(w * scale) || sky.height !== Math.round(h * scale)) { sky.width = Math.round(w * scale); sky.height = Math.round(h * scale); }
 pen.setTransform(scale, 0, 0, scale, 0, 0);
 pen.clearRect(0, 0, w, h);
 const sx = still ? 0 : scroller ? scroller.scrollLeft : 0, sy = still ? 0 : scroller ? scroller.scrollTop : scrollY;
 const wrap = (v, max) => ((v % max) + max) % max;
 for (const d of dots) {
  pen.globalAlpha = .25 + d.depth;
  pen.fillStyle = '#d5dbf8';
  pen.beginPath();
  pen.arc(wrap(d.x * w - sx * d.depth, w), wrap(d.y * h - sy * d.depth, h), d.r, 0, 7);
  pen.fill();
 }
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
(scroller || window).addEventListener('scroll', queue, {passive: true});
addEventListener('resize', queue);
paint();
