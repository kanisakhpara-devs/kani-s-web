const box = document.querySelector('.timeline'), list = box.querySelector('ol'), svg = box.querySelector('svg'), note = document.querySelector('#blog-status');
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };

function join() { // draw the line from star to star
 const at = box.getBoundingClientRect();
 const stars = [...list.children].map(li => { const r = li.getBoundingClientRect(); return [r.left - at.left + 7, r.top - at.top + 17]; });
 // go straight down past the text, then across to the next star
 const points = stars.flatMap(([x, y], i) => i ? [[stars[i - 1][0], y - 50], [x, y]] : [[x, y]]);
 const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
 line.setAttribute('points', points.join(' ')); line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#5566b5');
 svg.replaceChildren(line);
}

fetch('/assets/data/posts.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(posts => {
 posts.sort((a, b) => a.date.localeCompare(b.date)); // oldest first
 list.replaceChildren(...posts.map(p => {
  const li = document.createElement('li'), h = document.createElement('h2'), a = make('a', p.title);
  a.href = '/post.html?id=' + p.id; h.append(a);
  const t = make('time', new Date(p.date + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}));
  t.dateTime = p.date;
  li.append(h, t, ...(p.summary ? [make('p', p.summary)] : []));
  return li;
 }));
 const next = document.createElement('li'); next.className = 'next'; next.append(make('p', 'The next one goes here.')); list.append(next);
 [...list.children].forEach((li, i) => li.style.setProperty('--x', [0, 220, 90, 320][i % 4] + 'px'));
 note.textContent = 'Oldest at the top, newest at the bottom.';
 join(); document.fonts.ready.then(join); addEventListener('resize', join);
}).catch(() => { note.textContent = "The posts didn't load. Refresh the page to try again."; });
