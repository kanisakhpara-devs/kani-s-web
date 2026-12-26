const spot = document.querySelector('#post');
const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
fetch('/assets/data/posts.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(posts => {
 const p = posts.find(x => x.id === new URLSearchParams(location.search).get('id'));
 if (!p) return spot.replaceChildren(make('h1', 'Absolutely nothing came up.'), make('p', "This post doesn't exist, or it was removed."));
 document.title = p.title + ', Kanishq';
 const t = make('time', new Date(p.date + 'T00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}));
 t.dateTime = p.date;
 const body = document.createElement('div'); body.className = 'prose';
 body.innerHTML = p.body; // cleaned by the worker when it was saved, and _headers blocks inline scripts
 spot.replaceChildren(make('h1', p.title), t, body);
}).catch(() => spot.replaceChildren(make('p', "The post didn't load. Refresh the page to try again.")));
