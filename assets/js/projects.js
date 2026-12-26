document.querySelector('.list').append(...projects.map(([name, about, area, status, , page]) => {
 const li = document.createElement('li'), h = document.createElement('h2'), p = document.createElement('p'), s = document.createElement('small');
 if (page) { const a = document.createElement('a'); a.href = page; a.textContent = name; h.append(a); } else h.textContent = name;
 p.textContent = about; s.textContent = `${area}, ${status}`;
 li.append(h, ...(about ? [p] : []), s);
 return li;
}));
