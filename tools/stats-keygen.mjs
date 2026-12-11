// One-time setup. Usage: STATS_PASSWORD=... node tools/stats-keygen.mjs
// Creates the key pair for the stats page: the public key (tools/stats-public-key.json) lets
// tools/make-stats.mjs encrypt new data without the password; the private key is stored only
// encrypted with the password (public/stats/key.json), so only someone with it can read the data.
import { webcrypto as c } from "node:crypto";
import { writeFileSync } from "node:fs";
const pw = process.env.STATS_PASSWORD;
if (!pw) { console.error("STATS_PASSWORD required"); process.exit(1); }
const b64 = (u) => Buffer.from(u).toString("base64");
const pair = await c.subtle.generateKey({ name: "RSA-OAEP", modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"]);
const pub = await c.subtle.exportKey("jwk", pair.publicKey);
const pkcs8 = new Uint8Array(await c.subtle.exportKey("pkcs8", pair.privateKey));
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
const key = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, key, pkcs8));
writeFileSync(new URL("./stats-public-key.json", import.meta.url), JSON.stringify(pub) + "\n");
writeFileSync(new URL("../public/stats/key.json", import.meta.url), JSON.stringify({ v: 2, it: 250000, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
console.log("ok");
