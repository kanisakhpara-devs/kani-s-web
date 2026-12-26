const $ = s => document.querySelector(s);
const view = $('#view'), web = $('#web'), box = $('main'), svg = $('#web>svg'), out = $('#results'), input = $('#q');
const niceDate = d => new Date(d + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const UP = 105; // how far the box starts above the middle of the web

// shuffle with a fixed seed so the lists mix but the map never moves
let seed = 7;
const topics = [...mine, ...maybe, ...nope].map(t => [seed = seed * 16807 % 2147483647, t]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const nodes = topics.map(t => {
 const a = make('a', t);
 a.className = 'topic' + (mine.includes(t) ? ' mine' : '');
 a.href = '#' + encodeURIComponent(t); a.draggable = false;
 a.onclick = () => { if (a.getAttribute('href') === location.hash) render(); };
 web.append(a);
 $('#all').append(new Option(t));
 return {t, a};
});

let cx, cy, held = false;
function layout() {
 const placed = [{x: 0, y: 0, w: box.offsetWidth + 40, h: 250}];
 nodes.forEach(n => {
  n.w = n.a.offsetWidth + 26; n.h = n.a.offsetHeight + 30;
  for (let r = 0;; r += .06) { // walk out along a spiral until there is a free spot
   n.x = 26 * r * Math.cos(r); n.y = 15 * r * Math.sin(r);
   if (!placed.some(p => Math.abs(p.x - n.x) * 2 < p.w + n.w && Math.abs(p.y - n.y) * 2 < p.h + n.h)) break;
  }
  placed.push(n);
 });
 cx = Math.max(view.clientWidth / 2, ...nodes.map(n => Math.abs(n.x) + n.w / 2 + 30));
 cy = Math.max(view.clientHeight / 2, ...nodes.map(n => Math.abs(n.y) + n.h / 2 + 60));
 web.style.width = cx * 2 + 'px'; web.style.height = cy * 2 + 'px';
 svg.setAttribute('width', cx * 2); svg.setAttribute('height', cy * 2);
 svg.replaceChildren();
 const far = n => Math.hypot(n.x, n.y * 1.7);
 nodes.forEach(n => {
  // join the nearest star closer in, so chains form constellations
  n.to = null;
  const closer = nodes.filter(m => far(m) < far(n) - 1);
  const near = m => Math.hypot(m.x - n.x, m.y - n.y);
  if (closer.length > 6) n.to = closer.reduce((a, b) => near(b) < near(a) ? b : a);
  n.a.style.left = cx + n.x + 'px'; n.a.style.top = cy + n.y + 'px';
  n.line = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'line'));
  n.a.onpointerenter = n.a.onfocus = () => { held = true; trace(n, true); };
  n.a.onpointerleave = n.a.onblur = () => { held = false; trace(n, false); trace(nodes.find(m => m.t === input.value), true); };
 });
 box.style.left = cx + 'px'; box.style.top = cy - UP + 'px';
 draw(0);
}

// light the whole path from a topic back to the box
function trace(n, on) { for (; n; n = n.to) n.line.classList.toggle('on', on); }

function draw(time) {
 nodes.forEach((n, i) => {
  n.dx = 7 * Math.sin(time / 4000 + i);
  n.dy = 7 * Math.cos(time / 5000 + i * 2);
  n.a.style.translate = `${n.dx}px ${n.dy}px`;
 });
 nodes.forEach(({line, x, y, dx, dy, to}) => {
  line.setAttribute('x1', cx + x + dx); line.setAttribute('y1', cy + y + dy);
  line.setAttribute('x2', cx + (to ? to.x + to.dx : 0)); line.setAttribute('y2', cy + (to ? to.y + to.dy : 0));
 });
}
let clock = 0, last = 0;
function drift(now) {
 if (!held) { clock += Math.min(now - last, 50); draw(clock); } // hold still while a topic is hovered or focused
 last = now;
 requestAnimationFrame(drift);
}

function centre(behavior) {
 view.scrollTo({left: cx - view.clientWidth / 2, top: cy - UP - Math.max(16, (view.clientHeight - box.offsetHeight) / 2), behavior});
}

function render() {
 let query = '';
 try { query = decodeURIComponent(location.hash.slice(1)); } catch {}
 input.value = query;
 const r = search(query);
 out.replaceChildren();
 if (r?.found.length) {
  const ul = document.createElement('ul');
  r.found.forEach(([name, about, area, status, , page]) => {
   const li = document.createElement('li'), h = make('h3', page ? '' : name);
   if (page) { const a = make('a', name); a.href = page; h.append(a); }
   li.append(h, ...(about ? [make('p', about)] : []), make('small', `${area}, ${status}`));
   ul.append(li);
  });
  out.append(make('h2', `${r.found.length} ${r.found.length === 1 ? 'result' : 'results'} for ${query}`), ul);
 } else if (r) out.append(make('h2', r.yet ? 'Nothing on this, yet.' : 'Absolutely nothing came up.'));
 nodes.forEach(n => n.line.classList.remove('on'));
 const here = nodes.find(n => n.t === query);
 if (here) { trace(here, true); here.a.classList.add(r.found.length ? 'found' : 'none'); }
 out.scrollTop = 0;
 centre(calm ? 'instant' : 'smooth');
}

$('form').onsubmit = e => {
 e.preventDefault();
 const h = '#' + encodeURIComponent(input.value.trim());
 if (h === (location.hash || '#')) render(); else location.hash = h;
};
addEventListener('hashchange', render);

// drag the background with a mouse; touch and trackpads scroll natively
web.onpointerdown = e => {
 if (e.pointerType !== 'mouse' || e.button || e.target.closest('main,a')) return;
 web.setPointerCapture(e.pointerId); web.classList.add('dragging');
};
web.onpointermove = e => { if (web.classList.contains('dragging')) view.scrollBy({left: -e.movementX, top: -e.movementY, behavior: 'instant'}); };
web.onpointerup = web.onpointercancel = () => web.classList.remove('dragging');

function start() { layout(); render(); centre('instant'); }
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; start(); } });
start();
fetch('/assets/data/posts.json').then(r => r.ok ? r.json() : []).then(list => {
 posts = list.map(p => [p.title, p.summary, 'Blog post', niceDate(p.date), p.words, '/post.html?id=' + p.id]);
 if (posts.length && location.hash) render();
}).catch(() => {}); // the web still works without the blog
document.fonts.ready.then(() => { start(); if (!calm) requestAnimationFrame(drift); }); // real fonts change topic widths
