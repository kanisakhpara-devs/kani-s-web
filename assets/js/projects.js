const deck = document.querySelector('#deck'), cards = [...document.querySelectorAll('.card')], stories = [...document.querySelectorAll('.story')], reads = [...document.querySelectorAll('.read')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

stories.forEach(s => (s.hidden = true)); // without JavaScript, every story just shows
deck.classList.add('sealed');

const table = document.querySelector('.cards'), showAll = document.querySelector('#show-all');
let rushed = false, wake = () => {}, floating = null; // floating: the card waiting to be tapped
const wait = ms => new Promise(done => { if (rushed) return done(); wake = done; setTimeout(done, ms); });
const tap = () => new Promise(done => { if (rushed) return done(); wake = done; });
const move = (el, frames, duration, easing) => el.animate(frames, {duration, easing, fill: 'forwards'});

function flip(card, on) {
 card.toggleAttribute('data-flipped', on);
 card.children[0].setAttribute('aria-hidden', on); card.children[1].setAttribute('aria-hidden', !on);
}

// one card at a time: it pops up, a tap turns it over to its stats, then it drops onto the table
async function reveal() {
 const slots = cards.map(c => c.parentElement);
 slots.forEach(li => li.classList.add('waiting'));
 deck.classList.remove('sealed', 'tearing'); deck.classList.add('revealing');
 slots.forEach(li => (li.inert = true)); showAll.hidden = false;
 for (const [i, li] of slots.entries()) {
  if (rushed) break;
  const sideways = table.scrollWidth > table.clientWidth; // on phones the table scrolls to each card instead
  if (sideways) table.scrollLeft = li.offsetLeft - (table.clientWidth - li.offsetWidth) / 2;
  const t = table.getBoundingClientRect(), r = li.getBoundingClientRect();
  const x = sideways ? 0 : t.left + t.width / 2 - r.left - r.width / 2;
  const up = sideways ? `translate(0,-8px) scale(1.03)` : `translate(${x}px,-34px) scale(1.12)`;
  li.classList.remove('waiting'); li.classList.add('floating');
  move(li, [{transform: `translate(${x}px,60px) scale(.4)`, opacity: 0}, {transform: up, opacity: 1}], 380, 'cubic-bezier(.2,1.4,.4,1)');
  li.inert = false; floating = cards[i]; cards[i].focus({preventScroll: true});
  await tap();
  if (rushed) break;
  flip(cards[i], true);
  await wait(2000);
  if (rushed) break;
  li.classList.remove('floating'); li.inert = true;
  move(li, [{transform: up}, {transform: 'none', offset: .72, easing: 'ease-out'}, {transform: 'scale(.97)', offset: .84}, {transform: 'none'}], 460, 'cubic-bezier(.6,0,.9,.5)');
  await wait(340);
  table.animate([{translate: '0 0'}, {translate: '0 5px'}, {translate: '0 0'}], 160); // the table shakes a little
  await wait(260);
 }
 slots.forEach((li, i) => {
  li.classList.remove('waiting', 'floating'); li.getAnimations().forEach(n => n.cancel()); li.inert = false;
  if (rushed) flip(cards[i], false);
 });
 deck.classList.remove('revealing'); floating = null;
 table.scrollLeft = 0; showAll.hidden = true;
 cards[0].focus({preventScroll: true});
}
showAll.onclick = () => { rushed = true; wake(); };

document.querySelector('#open-pack').onclick = () => {
 if (deck.classList.contains('tearing')) return;
 if (calm) { deck.classList.remove('sealed'); return cards[0].focus({preventScroll: true}); }
 deck.classList.add('tearing');
 deck.scrollIntoView({behavior: 'smooth'});
 setTimeout(() => { if (deck.classList.contains('sealed')) reveal(); }, 700);
};
document.querySelector('#skip-pack').onclick = () => { deck.classList.remove('sealed', 'tearing'); cards[0].focus({preventScroll: true}); };

cards.forEach(c => {
 c.onclick = () => {
  if (deck.classList.contains('revealing')) { if (c === floating) { floating = null; wake(); } return; }
  flip(c, !c.hasAttribute('data-flipped'));
 };
 c.onpointermove = e => { // lean towards the mouse
  if (calm || e.pointerType !== 'mouse') return;
  const r = c.parentElement.getBoundingClientRect();
  c.style.setProperty('--mx', (1 - (e.clientX - r.left) / r.width) * 100 + '%');
  c.style.setProperty('--ty', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
  c.style.setProperty('--tx', (.5 - (e.clientY - r.top) / c.offsetHeight) * 12 + 'deg');
 };
 c.onpointerleave = () => { c.style.removeProperty('--mx'); c.style.removeProperty('--ty'); c.style.removeProperty('--tx'); };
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
 rushed = true; wake(); deck.classList.remove('sealed'); show(story.id); story.scrollIntoView();
}
addEventListener('hashchange', fromLink);
fromLink();
