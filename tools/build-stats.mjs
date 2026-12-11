// Builds the stats page data from raw Vercel Web Analytics results and encrypts it.
// Usage: STATS_PASSWORD=... node tools/build-stats.mjs raw.json
// raw.json: { "<projectId>": { "day": [...], "requestPath": [...], "referrerHostname": [...], "country": [...], "deviceType": [...] } }
// Each array is the "data" array returned by aggregate_pageviews for that dimension,
// from the "since" date in tools/stats-config.json until now.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const config = JSON.parse(readFileSync(new URL("./stats-config.json", import.meta.url), "utf8"));
const raw = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (!process.env.STATS_PASSWORD) { console.error("STATS_PASSWORD required"); process.exit(1); }

const rows = (list, key, out) => (list || []).map((r) => ({ [out]: r[key] ?? "", visitors: r.visitors || 0, pageviews: r.pageviews || 0 }));
const fmtDate = (d, withTime) => d.toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });

const sites = config.sites.map((site) => {
  const r = raw[site.projectId];
  if (!r) throw new Error("Missing raw data for " + site.projectId);
  return {
    name: site.name,
    labels: site.labels,
    flows: site.flows,
    days: (r.day || []).map((d) => ({ day: String(d.timestamp).slice(0, 10), visitors: d.visitors || 0, pageviews: d.pageviews || 0 })),
    paths: rows(r.requestPath, "requestPath", "path"),
    referrers: rows(r.referrerHostname, "referrerHostname", "name"),
    countries: rows(r.country, "country", "name").sort((a, b) => (a.name === "Others") - (b.name === "Others")),
    devices: rows(r.deviceType, "deviceType", "name"),
  };
});

const data = { updated: fmtDate(new Date(), true), since: fmtDate(new Date(config.since + "T12:00:00Z"), false), sites };
const tmp = join(tmpdir(), "stats-input.json");
writeFileSync(tmp, JSON.stringify(data));
execFileSync(process.execPath, [new URL("./make-stats.mjs", import.meta.url).pathname, tmp], { stdio: "inherit", env: process.env });
