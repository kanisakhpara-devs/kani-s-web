// Pretends to be GitHub so the editor can be tried on this computer. Saves go straight into this folder.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const hash = (b) => createHash("sha1").update(b).digest("hex");
createServer(async (req, res) => {
  const send = (code, data) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
  const path = (new URL(req.url, "http://x").pathname.match(/\/contents\/(assets\/(?:data\/posts\.json|img\/uploads\/[a-z0-9-]+\.(?:jpg|png)))$/) || [])[1];
  if (!path) return send(404, {});
  const file = fileURLToPath(new URL(path, root));
  const now = await readFile(file).catch(() => null);
  if (req.method === "GET") return now ? send(200, { sha: hash(now), content: now.toString("base64") }) : send(404, {});
  let body = "";
  for await (const part of req) body += part;
  const { content, sha } = JSON.parse(body);
  if (now && sha !== hash(now)) return send(409, {});
  await writeFile(file, Buffer.from(content, "base64"));
  send(200, {});
}).listen(8799, "127.0.0.1", () => console.log("Pretend GitHub is ready on port 8799"));
