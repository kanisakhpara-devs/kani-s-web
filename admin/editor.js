const $ = (s) => document.querySelector(s);
const screens = ["login", "posts", "write"];
const body = $("#body"), fields = ["title", "date", "summary", "words"];
const DRAFT = "kani-blog-draft";
let current = null; // the post being edited, or null for a new one
let dirty = false;

const say = (text) => { $("#message").textContent = text; if (text) scrollTo(0, 0); };
function show(id) {
  screens.forEach((s) => ($("#" + s).hidden = s !== id));
  $("#logout").hidden = id === "login";
}

async function call(method, route, data) {
  let r;
  try { r = await fetch("/admin/api/" + route, { method, headers: { "X-Kani": "1", "Content-Type": "application/json" }, body: data && JSON.stringify(data) }); }
  catch { throw Error("Couldn't reach the server. Check your internet and try again."); }
  const j = await r.json().catch(() => ({ error: "The editor's server isn't running here." }));
  if (r.ok) return j;
  throw Object.assign(Error(j.error), { status: r.status });
}

// one small pop-up for links, image descriptions and deleting
function ask(label, { value = "", button = "OK", input = true } = {}) {
  $("#ask-label").textContent = label; $("#answer").value = value; $("#answer").hidden = !input; $("#ask-ok").textContent = button;
  const d = $("#ask"); d.returnValue = ""; d.showModal();
  return new Promise((done) => d.addEventListener("close", () => done(d.returnValue === "ok" ? (input ? $("#answer").value.trim() : true) : null), { once: true }));
}
$("#ask form").onsubmit = (e) => { if (!e.submitter) return; e.preventDefault(); $("#ask").close(e.submitter.value); };
$("#answer").onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("#ask").close("ok"); } }; // Enter means OK, not Cancel

/* ---------- signing in ---------- */
$("#login-form").onsubmit = async (e) => {
  e.preventDefault();
  try { await call("POST", "login", { secret: $("#secret").value }); $("#secret").value = ""; say(""); await list(); }
  catch (err) { say(err.message); }
};
$("#logout").onclick = async () => {
  if (dirty && !(await ask("Sign out? This computer keeps your draft.", { input: false, button: "Sign out" }))) return;
  try { await call("POST", "logout"); dirty = false; say(""); show("login"); } catch (err) { say(err.message); }
};

/* ---------- the list ---------- */
async function list() {
  const { posts } = await call("GET", "posts");
  posts.sort((a, b) => b.date.localeCompare(a.date));
  $("#post-list").replaceChildren(...posts.map((p) => {
    const li = document.createElement("li"), h = document.createElement("h2"), b = document.createElement("button"), t = document.createElement("small");
    b.type = "button"; b.className = "plain"; b.textContent = p.title; b.onclick = () => open(p);
    t.textContent = p.date; h.append(b); li.append(h, t);
    return li;
  }));
  show("posts");
}
$("#new").onclick = () => open(null);
$("#back").onclick = async () => {
  if (dirty && !(await ask("Leave without publishing? This computer keeps your draft.", { input: false, button: "Leave" }))) return;
  dirty = false;
  try { say(""); await list(); } catch (err) { say(err.message); }
};

/* ---------- writing ---------- */
const readForm = () => ({ ...Object.fromEntries(fields.map((f) => [f, $("#" + f).value])), body: body.innerHTML });
function fill(p) { fields.forEach((f) => ($("#" + f).value = p[f] || "")); body.innerHTML = p.body || "<p><br></p>"; }

async function open(post) {
  current = post; dirty = false;
  const d = new Date();
  fill(post || { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` });
  $("#remove").hidden = !post;
  $("#save").textContent = post ? "Save changes" : "Publish post";
  say(""); show("write"); scrollTo(0, 0);
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(DRAFT)); } catch {}
  if (draft && draft.id === (post?.id || null) && (await ask("You have an unfinished draft of this on this computer. Use it?", { input: false, button: "Use draft" }))) {
    fill(draft); dirty = true;
    if (current) current = { ...current, saved: draft.saved }; // so an older draft can't overwrite a newer save
  }
}
let timer;
function changed() {
  dirty = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    try { localStorage.setItem(DRAFT, JSON.stringify({ ...readForm(), id: current?.id || null, saved: current?.saved })); }
    catch { say("This draft is too big to keep on this computer, so publish it before you close the page."); }
  }, 800);
}
$("#post-form").oninput = changed;
addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });

document.execCommand("defaultParagraphSeparator", false, "p");
function run(cmd, value) { body.focus(); document.execCommand(cmd, false, value); changed(); }
$(".tools").onmousedown = (e) => e.preventDefault(); // keep the text selected
$(".tools").onclick = (e) => {
  const b = e.target.closest("button");
  if (b?.dataset.cmd) run(b.dataset.cmd);
  if (/List$/.test(b?.dataset.cmd)) unwrapLists();
  if (b?.dataset.block) setBlock(b.dataset.block);
};
$("#clear").onclick = () => { run("removeFormat"); run("unlink"); setBlock("p"); };

const inside = (tag) => { const n = getSelection().anchorNode, e = (n?.nodeType === 1 ? n : n?.parentElement)?.closest(tag); return e && body.contains(e) ? e : null; };
function unwrapLists() { // the browser puts new lists inside the paragraph they came from
  const range = where();
  body.querySelectorAll("p > ul, p > ol").forEach((l) => l.parentElement.replaceWith(...l.parentElement.childNodes));
  if (range) goTo(range);
}
function setBlock(tag) {
  const pre = inside("pre");
  if (!pre) return run("formatBlock", `<${tag}>`);
  if (tag === "pre") return;
  const next = document.createElement(tag); // the browser can't turn a code block back by itself
  next.append(...pre.childNodes); pre.replaceWith(next);
  goTo(null); getSelection().selectAllChildren(next); getSelection().collapseToEnd(); changed();
}
// Enter leaves a quote. In code it adds a line, and pressing it on a blank last line leaves the code.
body.onkeydown = (e) => {
  if (e.key !== "Enter" || e.shiftKey) return;
  const pre = inside("pre");
  if (inside("blockquote")) { e.preventDefault(); run("insertParagraph"); run("formatBlock", "<p>"); }
  else if (pre) {
    e.preventDefault();
    const s = getSelection(), rest = document.createRange();
    rest.selectNodeContents(pre); rest.setStart(s.focusNode, s.focusOffset);
    const before = document.createRange();
    before.selectNodeContents(pre); before.setEnd(s.focusNode, s.focusOffset);
    const html = document.createElement("div"); html.append(before.cloneContents());
    html.querySelectorAll("br").forEach((b) => b.replaceWith("\n"));
    if (!rest.toString().trim() && /\n$/.test(html.textContent)) {
      while (pre.lastChild && (pre.lastChild.nodeName === "BR" || !pre.lastChild.textContent.trim())) pre.lastChild.remove();
      if (pre.lastChild?.nodeType === 3) pre.lastChild.data = pre.lastChild.data.trimEnd();
      const p = document.createElement("p"); p.innerHTML = "<br>"; pre.after(p);
      s.collapse(p, 0); changed();
    } else run("insertLineBreak");
  }
};

// a pop-up steals the text selection, so remember it and put it back
const where = () => { const s = getSelection(); return s.rangeCount && body.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null; };
function goTo(range) {
  body.focus();
  const s = getSelection();
  if (range) { s.removeAllRanges(); s.addRange(range); } else { s.selectAllChildren(body); s.collapseToEnd(); }
}
const safe = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
$("#link").onclick = async () => {
  const range = where();
  let url = await ask("Link address");
  if (!url) return;
  if (!/^(https?:\/\/|mailto:|\/)/i.test(url)) url = "https://" + url;
  goTo(range);
  if (range && !range.collapsed) run("createLink", url); else run("insertHTML", `<a href="${safe(url)}">${safe(url)}</a>`);
};
let spot = null;
$("#image").onclick = () => { spot = where(); $("#file").click(); };
$("#file").onchange = async () => {
  const file = $("#file").files[0];
  $("#file").value = "";
  if (!file) return;
  try {
    const data = await shrink(file);
    const alt = await ask("Describe the image for people who can't see it");
    if (alt === null) return;
    goTo(spot);
    run("insertHTML", `<img src="${data}" alt="${safe(alt)}"><p><br></p>`);
  } catch { say("That file couldn't be opened as an image. Try a JPG or PNG."); }
};
async function shrink(file) { // phone photos are huge, so cap them at 1600 pixels
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const png = file.type === "image/png" ? c.toDataURL("image/png") : "";
  return png && png.length < 1_500_000 ? png : c.toDataURL("image/jpeg", 0.85); // keep PNG for screenshots and see-through logos
}
// pasted text loses its old styling, so posts always match the site
body.onpaste = (e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); changed(); };
body.ondrop = (e) => e.preventDefault();

$("#post-form").onsubmit = async (e) => {
  e.preventDefault();
  const button = $("#save"), label = button.textContent;
  button.disabled = true; button.textContent = "Saving";
  try {
    for (const img of body.querySelectorAll('img[src^="data:"]')) { // images upload only when you publish
      img.dataset.up ||= (await call("POST", "upload", { data: img.getAttribute("src") })).url;
    }
    const copy = body.cloneNode(true);
    copy.querySelectorAll("img[data-up]").forEach((i) => i.setAttribute("src", i.dataset.up));
    await call("PUT", "posts", { ...readForm(), body: copy.innerHTML, id: current?.id, saved: current?.saved });
    clearTimeout(timer); localStorage.removeItem(DRAFT); dirty = false;
    await list();
    say("Saved. The website updates in about a minute.");
  } catch (err) {
    say(err.status === 401 ? "You were signed out. Your draft is kept on this computer: reload the page and sign in again." : err.message);
  } finally { button.disabled = false; button.textContent = label; }
};
$("#remove").onclick = async () => {
  if (!(await ask(`Delete "${current.title}" from the blog?`, { input: false, button: "Delete post" }))) return;
  try { await call("DELETE", "posts?id=" + encodeURIComponent(current.id)); clearTimeout(timer); localStorage.removeItem(DRAFT); dirty = false; await list(); say("Post deleted."); }
  catch (err) { say(err.message); }
};

list().catch((err) => { show("login"); if (err.status !== 401) say(err.message); });
