// Usage: node tools/make-stats.mjs input.json
// Encrypts the plain stats JSON into public/stats/data.json with a fresh AES-GCM key,
// wrapped with the public key in tools/stats-public-key.json (RSA-OAEP). No password needed.
import { webcrypto as c } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const src = process.argv[2];
if (!src) { console.error("input file required"); process.exit(1); }
const b64 = (u) => Buffer.from(u).toString("base64");
const jwk = JSON.parse(readFileSync(new URL("./stats-public-key.json", import.meta.url), "utf8"));
const pub = await c.subtle.importKey("jwk", jwk, { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]);
const aes = await c.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
const rawKey = new Uint8Array(await c.subtle.exportKey("raw", aes));
const wk = new Uint8Array(await c.subtle.encrypt({ name: "RSA-OAEP" }, pub, rawKey));
const iv = c.getRandomValues(new Uint8Array(12));
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, aes, new TextEncoder().encode(readFileSync(src, "utf8"))));
writeFileSync(new URL("../public/stats/data.json", import.meta.url), JSON.stringify({ v: 2, wk: b64(wk), iv: b64(iv), ct: b64(ct) }));
console.log("ok");
