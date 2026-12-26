const deck = document.querySelector('#deck'), cards = [...document.querySelectorAll('.card')], stories = [...document.querySelectorAll('.story')], reads = [...document.querySelectorAll('.read')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

stories.forEach(s => (s.hidden = true)); // without JavaScript, every story just shows
deck.classList.add('sealed');

function deal() {
 const middle = deck.getBoundingClientRect().left + deck.offsetWidth / 2;
 cards.forEach((c, i) => {
  const li = c.parentElement, r = li.getBoundingClientRect();
  li.style.setProperty('--i', i);
  li.style.setProperty('--fx', middle - (r.left + r.width / 2) + 'px'); // start from where the pack was
  li.style.setProperty('--fy', '40px');
  li.style.setProperty('--spin', [-30, 20, -20, 30][i] + 'deg');
 });
 deck.classList.remove('sealed', 'tearing');
 deck.classList.add('dealt');
}
document.querySelector('#open-pack').onclick = () => {
 if (deck.classList.contains('tearing')) return;
 deck.classList.add('tearing');
 setTimeout(() => { deal(); cards[0].focus({preventScroll: true}); }, calm ? 0 : 700);
};
document.querySelector('#skip-pack').onclick = () => { deck.classList.remove('sealed'); cards[0].focus({preventScroll: true}); };

cards.forEach(c => {
 const [front, rear] = c.children;
 c.onclick = () => {
  const flipped = c.toggleAttribute('data-flipped');
  front.setAttribute('aria-hidden', flipped); rear.setAttribute('aria-hidden', !flipped);
 };
 c.onpointermove = e => { // lean towards the mouse
  if (calm || e.pointerType !== 'mouse') return;
  const r = c.parentElement.getBoundingClientRect();
  c.style.setProperty('--ty', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
  c.style.setProperty('--tx', (.5 - (e.clientY - r.top) / c.offsetHeight) * 12 + 'deg');
 };
 c.onpointerleave = () => { c.style.removeProperty('--ty'); c.style.removeProperty('--tx'); };
});

function show(id) {
 stories.forEach(s => (s.hidden = s.id !== id));
 reads.forEach(b => b.setAttribute('aria-expanded', b.getAttribute('aria-controls') === id));
}
reads.forEach(b => (b.onclick = () => {
 const id = b.getAttribute('aria-controls'), closing = b.getAttribute('aria-expanded') === 'true';
 show(closing ? '' : id);
 history.replaceState(null, '', closing ? location.pathname : '#' + id);
 if (!closing) { const s = document.getElementById(id); s.focus({preventScroll: true}); s.scrollIntoView({behavior: calm ? 'auto' : 'smooth'}); }
}));

// a link straight to one project skips the pack
function fromLink() {
 const story = stories.find(s => '#' + s.id === location.hash);
 if (!story) return;
 deck.classList.remove('sealed'); show(story.id); story.scrollIntoView();
}
addEventListener('hashchange', fromLink);
fromLink();
