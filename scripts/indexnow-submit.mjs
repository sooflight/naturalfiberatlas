#!/usr/bin/env node
/**
 * Notify IndexNow search engines (Bing, Yandex, Seznam, Naver…; Bing also feeds ChatGPT
 * search and Copilot) that the Atlas URLs changed. Reads the LIVE sitemap, so run it after
 * a production deploy:
 *
 *   node scripts/indexnow-submit.mjs              # submit every URL in the live sitemap
 *   node scripts/indexnow-submit.mjs /fiber/hemp  # submit specific paths only
 *
 * The key file lives at public/<key>.txt and is served at https://naturalfiberatlas.com/<key>.txt.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ORIGIN = "https://naturalfiberatlas.com";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const keyFile = fs.readdirSync(path.join(root, "public")).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("IndexNow key file (public/<32 hex>.txt) not found");
const key = keyFile.replace(/\.txt$/, "");

let urls = process.argv.slice(2).map((p) => (p.startsWith("http") ? p : `${ORIGIN}${p}`));
if (urls.length === 0) {
  const xml = await (await fetch(`${ORIGIN}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(ORIGIN).host,
    key,
    keyLocation: `${ORIGIN}/${keyFile}`,
    urlList: urls,
  }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} — ${urls.length} URL(s)`);
if (res.status >= 400) {
  console.log(await res.text());
  process.exit(1);
}
