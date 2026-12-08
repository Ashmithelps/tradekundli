// Serve a built folder locally (static-host routing: /privacy -> privacy.html). Usage: tsx scripts/serve.ts out 4321
import { join } from "node:path";
import { serveDir } from "./lib/serve-out";

const dir = join(process.cwd(), process.argv[2] ?? "out");
const port = Number(process.argv[3] ?? 4321);
const { url } = await serveDir(dir, port);
console.log(`Serving ${dir} at ${url}`);
