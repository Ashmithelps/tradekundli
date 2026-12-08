// Tiny static file server for the built site (out/), used by the Playwright scripts.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".csv": "text/csv",
  ".xml": "application/xml",
};

export function serveDir(OUT: string, port = 0): Promise<{ url: string; close: () => void }> {
  const server = createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? "/").split("?")[0]!);
    if (p.endsWith("/")) p += "index.html";
    let file = join(OUT, p);
    // Like the static host (Vercel): /privacy -> privacy.html (even though out/privacy/ is also a folder).
    if ((!existsSync(file) || statSync(file).isDirectory()) && existsSync(`${file}.html`))
      file = `${file}.html`;
    else if (
      existsSync(file) &&
      statSync(file).isDirectory() &&
      existsSync(join(file, "index.html"))
    )
      file = join(file, "index.html");
    if (!file.startsWith(OUT) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) =>
    server.listen(port, "127.0.0.1", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      resolve({ url: `http://127.0.0.1:${port}/`, close: () => server.close() });
    }),
  );
}
