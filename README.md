# Kanishq's website

Plain HTML, CSS and JavaScript with no build step, made to run on Cloudflare Workers, the same way as `bossbotix-website`. One small Worker script runs only the `/admin` blog editor.

## What's in this folder

| Path | What it is |
|---|---|
| `index.html` | Home page: the search box and the star web |
| `projects.html`, `blog.html`, `awards.html`, `sponsor.html`, `about.html`, `contact.html` | The menu pages |
| `bossbotix.html`, `necklace.html`, `the-rock.html`, `opia.html` | Project pages |
| `post.html` | Shows one blog post |
| `404.html` | Shown for any address that doesn't exist |
| `admin/` | The blog editor |
| `worker/index.js` | The editor's back end: signing in, cleaning posts, saving to GitHub |
| `assets/js/data.js` | Projects and topics. Edit the lists marked `EDIT ME`; the browser console warns if a topic gives the wrong message |
| `assets/js/web.js` | The star web and search |
| `assets/js/stars.js` | The faint moving stars behind every page |
| `assets/data/posts.json` | Every blog post |
| `assets/img/uploads/` | Images added through the editor |
| `tools/local-github.mjs` | Pretends to be GitHub, for trying the editor on this computer |
| `.assetsignore` | Files Cloudflare must never serve |

Text on a page is edited directly in its HTML file. The menu is repeated in every page, so change it in all of them.

## Before going online

Search the folder for "To add" and fill in or remove each one. Keep `necklace.html` general until TIS confirms what can be public, and `the-rock.html` general until the trademark and design patent are filed.

## Running it on your computer

Copy `.dev.vars.example` to `.dev.vars` (already done on Kanishq's computer), then run these in two terminals:

```
node tools/local-github.mjs
```

```
npx wrangler dev
```

Open http://localhost:8787. The editor is at http://localhost:8787/admin, and the secret to sign in is in `.dev.vars`. Posts saved this way are real changes to `assets/data/posts.json` in this folder.

## Putting it online

1. In GitHub Desktop, add this folder and publish it as a **private** repository (this README mentions things that are not public yet). If the repository isn't called `kani-s-web`, change `GITHUB_REPO` in `wrangler.jsonc` to match.
2. In Cloudflare, go to Workers and Pages, create a project from that repository, and name it `kanis-web`. Leave the build command empty and keep the deploy command `npx wrangler deploy`.
3. On GitHub, make a fine-grained token for this repository only, with Contents set to Read and write. It expires, so set a reminder.
4. In the Cloudflare project, open Settings, then Variables and Secrets, and add two secrets:
   - `ADMIN_SECRET`: what you type to sign in. Use a long random one from a password manager. The editor refuses anything under 20 characters. It is the only lock on the editor, so don't reuse a password.
   - `GITHUB_TOKEN`: the token from step 3.
5. Open `/admin` on the live site and sign in.

Every save in the editor is a commit to GitHub, and Cloudflare then updates the site in about a minute. Before editing files on the computer again, pull in GitHub Desktop to get the posts. Changing `ADMIN_SECRET` signs everyone out. Deleting a post removes it from the blog, but its images and old versions stay in the GitHub history.
