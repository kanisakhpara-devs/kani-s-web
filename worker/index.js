// Serves the static site, and runs the /admin editor's API:
//   POST   /admin/api/login          check the secret, set a session cookie
//   POST   /admin/api/logout
//   GET    /admin/api/posts          every post
//   PUT    /admin/api/posts          add a post, or change the one with the same id
//   DELETE /admin/api/posts?id=...   remove a post
//   POST   /admin/api/upload         add an image to assets/img/uploads/
//
// Secrets (Cloudflare dashboard > this Worker > Settings > Variables and Secrets):
//   ADMIN_SECRET   what you type to sign in, 20 or more characters. Changing it signs everyone out.
//   GITHUB_TOKEN   fine-grained token, this repo only, Contents: read and write
// Variables: GITHUB_REPO (in wrangler.jsonc), GITHUB_BRANCH (default main), GITHUB_API (local testing only)

const POSTS = "assets/data/posts.json";
const COOKIE = "kani_admin";
const SESSION_HOURS = 12;
const enc = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/admin/api/")) return env.ASSETS.fetch(request);
    try {
      return await api(request, env, url);
    } catch (err) {
      if (!err.status) console.error(err);
      return json({ error: err.status ? err.message : "Something went wrong on the server." }, err.status || 500);
    }
  },
};

async function api(request, env, url) {
  const route = `${request.method} ${url.pathname.replace("/admin/api/", "")}`;
  // other websites can't send this header, so they can't act through a signed-in browser
  if (request.method !== "GET" && request.headers.get("X-Kani") !== "1") throw httpError(400, "Bad request.");
  if (!env.ADMIN_SECRET || env.ADMIN_SECRET.length < 20) throw httpError(500, "The editor isn't set up yet: ADMIN_SECRET is missing or shorter than 20 characters.");

  if (route === "POST login") {
    const { secret } = await readJson(request);
    // compare signatures, so the time taken says nothing about the secret
    if (!safeEqual(await sign(env, "login:" + String(secret || "")), await sign(env, "login:" + env.ADMIN_SECRET))) {
      await new Promise((r) => setTimeout(r, 900)); // slow down guessing
      throw httpError(401, "That secret isn't right.");
    }
    const until = String(Date.now() + SESSION_HOURS * 3600e3);
    return json({ ok: true }, 200, cookie(`${until}.${await sign(env, "session:" + until)}`, SESSION_HOURS * 3600));
  }
  if (route === "POST logout") return json({ ok: true }, 200, cookie("", 0));

  if (!(await signedIn(request, env))) throw httpError(401, "Please sign in again.");

  if (route === "GET posts") return json({ posts: (await readPosts(env)).posts });

  if (route === "PUT posts") {
    const input = await readJson(request);
    const post = await buildPost(input);
    const { posts, sha } = await readPosts(env);
    if (input.id) {
      const i = posts.findIndex((p) => p.id === input.id);
      if (i < 0) throw httpError(404, "That post was removed while you were editing it.");
      if (input.saved !== posts[i].saved) throw httpError(409, "This post was changed somewhere else while you were editing. Copy your text, reload, and try again.");
      post.id = input.id;
      posts[i] = post;
    } else {
      if (posts.some((p) => p.id === post.id)) post.id += "-" + Date.now().toString(36);
      posts.push(post);
    }
    await writePosts(env, posts, sha, `Blog: ${post.title}`);
    return json({ ok: true, post });
  }

  if (route === "DELETE posts") {
    const id = url.searchParams.get("id");
    const { posts, sha } = await readPosts(env);
    const keep = posts.filter((p) => p.id !== id);
    if (keep.length === posts.length) throw httpError(404, "That post is already gone.");
    await writePosts(env, keep, sha, `Remove blog post ${id}`);
    return json({ ok: true });
  }

  if (route === "POST upload") {
    const { data } = await readJson(request);
    // the editor always sends JPEG or PNG; check the first bytes, not just the label
    const m = String(data || "").match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+=*)$/);
    if (!m || !m[2].startsWith(m[1] === "png" ? "iVBORw0KGgo" : "/9j/")) throw httpError(400, "That image can't be used.");
    if (m[2].length > 4_500_000) throw httpError(400, "Images must be under 3 MB.");
    const path = `assets/img/uploads/${crypto.randomUUID()}.${m[1] === "png" ? "png" : "jpg"}`;
    await ghPut(env, path, m[2], "Blog: add an image");
    return json({ ok: true, url: "/" + path });
  }

  throw httpError(404, "Not found.");
}

/* ---------- posts ---------- */
async function buildPost({ title, date, summary, words, body }) {
  const line = (v, max) => String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
  title = line(title, 140);
  if (!title) throw httpError(400, "Give the post a title.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date))) throw httpError(400, "Pick a date for the post.");
  if (String(body || "").length > 200_000) throw httpError(400, "That post is too long.");
  const clean = await sanitize(String(body || ""));
  if (!clean.replace(/<(?!img)[^>]+>/g, "").trim()) throw httpError(400, "Write something in the post.");
  const id = (date + "-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-")).slice(0, 70).replace(/-+$/, "");
  return { id, date, title, summary: line(summary, 200), words: line(words, 300), body: clean, saved: Date.now() };
}

// Keep only blog formatting. Everything else, including scripts and styles, is dropped.
const ALLOWED = new Set(["p", "br", "b", "strong", "i", "em", "u", "s", "strike", "h2", "h3", "ul", "ol", "li", "a", "blockquote", "pre", "code", "hr", "img"]);
const DROP = new Set(["script", "style", "iframe", "object", "embed", "form", "input", "button", "textarea", "select", "svg", "math", "template", "noscript", "title"]);
async function sanitize(html) {
  const rw = new HTMLRewriter().on("*", {
    element(el) {
      const tag = el.tagName.toLowerCase();
      if (DROP.has(tag)) return void el.remove();
      const href = (el.getAttribute("href") || "").trim(), src = el.getAttribute("src") || "", alt = el.getAttribute("alt") || "";
      for (const [name] of [...el.attributes]) el.removeAttribute(name);
      if (tag === "div") el.tagName = "p";
      else if (!ALLOWED.has(tag)) el.removeAndKeepContent();
      else if (tag === "a") {
        if (/^(https?:\/\/|mailto:|\/(?![/\\]))/i.test(href)) el.setAttribute("href", href);
        else el.removeAndKeepContent();
      } else if (tag === "img") {
        if (!/^\/assets\/img\/uploads\/[a-z0-9-]+\.(jpg|png)$/.test(src)) return void el.remove();
        el.setAttribute("src", src);
        el.setAttribute("alt", alt);
        el.setAttribute("loading", "lazy");
      }
    },
    comments(c) { c.remove(); },
  });
  const out = await rw.transform(new Response(html, { headers: { "Content-Type": "text/html" } })).text();
  return out.replace(/<p>(\s|&nbsp;|<br>)*<\/p>/g, "").trim();
}

// shortcut: all posts share one file, and GitHub stops returning files over 1 MB this way; split it per post if it gets close
async function readPosts(env) {
  const r = await gh(env, `${POSTS}?ref=${env.GITHUB_BRANCH || "main"}`);
  if (!r.ok) throw httpError(502, `Couldn't read the posts from GitHub (${r.status}).`);
  const j = await r.json();
  const bytes = Uint8Array.from(atob(j.content.replace(/\n/g, "")), (c) => c.charCodeAt(0));
  return { posts: JSON.parse(new TextDecoder().decode(bytes)), sha: j.sha };
}
async function writePosts(env, posts, sha, message) {
  const bytes = enc.encode(JSON.stringify(posts, null, 1) + "\n");
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await ghPut(env, POSTS, btoa(bin), message, sha);
}

/* ---------- GitHub ---------- */
function gh(env, path, init = {}) {
  if (!env.GITHUB_TOKEN) throw httpError(500, "The editor isn't set up yet: GITHUB_TOKEN is missing.");
  return fetch(`${env.GITHUB_API || "https://api.github.com"}/repos/${env.GITHUB_REPO}/contents/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "kanis-web-editor", "X-GitHub-Api-Version": "2022-11-28" },
  });
}
async function ghPut(env, path, content, message, sha) {
  const r = await gh(env, path, { method: "PUT", body: JSON.stringify({ message, content, sha, branch: env.GITHUB_BRANCH || "main" }) });
  if (r.status === 409 || r.status === 422) throw httpError(409, "The blog was changed somewhere else at the same moment. Try saving again.");
  if (!r.ok) throw httpError(502, `Couldn't save to GitHub (${r.status}).`);
}

/* ---------- signing in ---------- */
async function sign(env, message) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.ADMIN_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function signedIn(request, env) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([0-9a-f]{64})`));
  return !!m && Number(m[1]) > Date.now() && safeEqual(m[2], await sign(env, "session:" + m[1]));
}
function cookie(value, age) {
  return { "Set-Cookie": `${COOKIE}=${value}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}` };
}

/* ---------- helpers ---------- */
async function readJson(request) {
  try { return Object(await request.json()); } catch { throw httpError(400, "Bad request."); }
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}
function httpError(status, message) { return Object.assign(new Error(message), { status }); }
