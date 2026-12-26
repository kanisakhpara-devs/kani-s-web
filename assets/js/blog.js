const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
const day = date => { const t = make('time', new Date(date + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})); t.dateTime = date; return t; };
const list = document.querySelector('#posts'), spot = document.querySelector('#post'), note = document.querySelector('#blog-status');

fetch('/assets/data/posts.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(posts => {
 if (list) {
  posts.sort((a, b) => b.date.localeCompare(a.date) || b.saved - a.saved);
  list.replaceChildren(...posts.map(p => {
   const li = document.createElement('li'), a = document.createElement('a');
   a.href = '/post?id=' + p.id;
   a.append(make('h2', p.title), ...(p.summary ? [make('p', p.summary)] : []), day(p.date));
   li.append(a);
   return li;
  }));
  note.textContent = posts.length ? 'What I built, what broke, and what I think about it.' : 'No posts yet. The first one is on its way.';
  return;
 }
 const p = posts.find(x => x.id === new URLSearchParams(location.search).get('id'));
 if (!p) return spot.replaceChildren(make('h1', 'Absolutely nothing came up.'), make('p', "This post doesn't exist, or it was removed."));
 document.title = p.title + ', Kanishq';
 const body = document.createElement('div'); body.className = 'prose';
 body.innerHTML = p.body; // cleaned by the worker when it was saved, and _headers blocks inline scripts
 spot.replaceChildren(make('h1', p.title), day(p.date), body);
}).catch(() => (note || spot).replaceChildren(make('span', "This didn't load. Refresh the page to try again.")));
