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

const config = {
  backendUrl: (process.env.BACKEND_URL || "").trim().replace(/\/+$/, ""),
  publicAppUrl: (process.env.PUBLIC_APP_URL || "").trim().replace(/\/+$/, "")
};

fs.writeFileSync(
  path.join(dist, "js", "config.js"),
  `window.JEETO_CONFIG = ${JSON.stringify(config)};\n`,
  "utf8"
);

console.log(`Built production frontend into ${dist}`);
