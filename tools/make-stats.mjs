// Usage: STATS_PASSWORD=... node tools/make-stats.mjs input.json
// Encrypts the plain stats JSON into public/stats/data.json (AES-GCM, PBKDF2).
import { webcrypto as c } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const pw = process.env.STATS_PASSWORD, src = process.argv[2];
if (!pw || !src) { console.error("STATS_PASSWORD and input file required"); process.exit(1); }
const b64 = (u) => Buffer.from(u).toString("base64");
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = await c.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(readFileSync(src, "utf8")));
writeFileSync(new URL("../public/stats/data.json", import.meta.url), JSON.stringify({ v: 1, it: 250000, salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) }));
console.log("ok");
