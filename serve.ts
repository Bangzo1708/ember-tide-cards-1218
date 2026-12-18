// Tiny static server for local play-testing: serves game/ on localhost.
// Node standard library only; the shipped game itself needs no server code.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "game");
const port = Number(process.env.PORT || 8080);

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function resolveRequestPath(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, "");
  const relative = clean === "/" || clean === "." ? "index.html" : clean.replace(/^[/\\]/, "");
  return join(rootDir, relative);
}

const server = createServer((request, response) => {
  const urlPath = (request.url || "/").split("?")[0];
  const filePath = resolveRequestPath(urlPath);
  if (!filePath.startsWith(rootDir) || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("not found");
    return;
  }
  const type = mimeTypes[extname(filePath)] || "application/octet-stream";
  const body = readFileSync(filePath);
  response.writeHead(200, { "content-type": type, "cache-control": "no-store", "content-length": body.length });
  response.end(request.method === "HEAD" ? undefined : body);
});

server.listen(port, () => {
  console.log(`Ember Tide at http://localhost:${port}/  (try ?shot=cover)`);
});
