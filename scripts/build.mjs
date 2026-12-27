import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const copyTargets = [
  "index.html",
  "controller.html",
  "404.html",
  "favicon.ico",
  "manifest.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "sw.js",
  "css",
  "js",
  "assets"
];

for (const item of copyTargets) {
  const src = path.join(root, item);
  const dest = path.join(dist, item);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required production asset: ${item}`);
  }
  fs.cpSync(src, dest, { recursive: true });
}

// Serve the Socket.IO browser client as a static file so pages load without waiting on the backend.
fs.mkdirSync(path.join(dist, "socket.io"), { recursive: true });
fs.copyFileSync(
  path.join(root, "node_modules", "socket.io", "client-dist", "socket.io.min.js"),
  path.join(dist, "socket.io", "socket.io.js")
);

const backendUrl = (process.env.BACKEND_URL || "").trim().replace(/\/+$/, "");
const publicAppUrl = (process.env.PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");

// On Netlify the backend (netlify/server/index.mjs) shares the site's own origin, so each deploy
// talks to its own backend. Setting BACKEND_URL points the site at an external backend instead.
const backendUrlExpr = !backendUrl && process.env.NETLIFY
  ? "window.location.origin"
  : JSON.stringify(backendUrl);

fs.writeFileSync(
  path.join(dist, "js", "config.js"),
  `window.JEETO_CONFIG = { backendUrl: ${backendUrlExpr}, publicAppUrl: ${JSON.stringify(publicAppUrl)} };\n`,
  "utf8"
);

console.log(`Built production frontend into ${dist}`);
