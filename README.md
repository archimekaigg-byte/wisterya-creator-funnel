# Lu creator funnel

Production: https://ludonio.vip (routes `/`, `/me`, `/lu`, `/hey`, `/more`, `/now`, `/view`, `/go/lu`, `/privacy-policy`, `/privacy`, `/info`, `/stats`).

## Configuration (`config/site.config.json`)

- `url_destinazione`: destination of the "chat with me" button (Bouncy). The 18+ check is done by the destination, not by this site.
- `foto_a`, `foto_b`: photos in `public/`.
- `apri_nel_browser`: shows the "Open in your browser" card inside Instagram (`public/inapp.js`). The card cannot be closed. Set to `false` to switch it off.
- `email_contatto`: replace the placeholder before publishing; the privacy page hides `@example.com` addresses.

## Rules

- The Content-Security-Policy allows no inline scripts. Keep `assetsInlineLimit: 0`.
- Serve the same pages and links to every visitor. No bot or reviewer filtering: Meta treats it as cloaking.

## Test pages

- `/hey` → `/more`: since 13 Dec 2026 `/hey` only asks to open `/more` in the phone's browser (`public/bridge.js`, same as `/now`). The button on `/more` leads to `https://bouncy.ai/ludomi`. (The second test pair `/hi` → `/here` was removed on 11 Dec 2026.)
- The test pages show no social links, and their footer links to a privacy page that names no company or service: `/privacy` (back to `/hey`) and `/info` (back to `/view`), both from `src/components/NeutralPrivacy.astro`. The other pages are unchanged.

## Statistics

- Visits are counted with Vercel Web Analytics (no cookies).
- `/stats`: password-protected summary. `tools/make-stats.mjs` encrypts the data in `public/stats/data.json` with the public key in `tools/stats-public-key.json`, so updating it needs no password. The matching private key is stored only encrypted with the page password, in `public/stats/key.json` (made once with `tools/stats-keygen.mjs`).
- Automatic refresh: a scheduled task reads Vercel Web Analytics for both projects, runs `tools/build-stats.mjs` (labels and paths per flow are in `tools/stats-config.json`) and pushes only `public/stats/data.json`. When a new address is added, add its label and flow to `tools/stats-config.json`.

- Stories link: `/now` → `/view`. `/now` only asks to open `/view` in the phone's browser (`public/bridge.js`): inside Instagram it shows the open-in-browser card, in any other browser it goes straight to `/view`. The button on `/view` leads to `https://bouncy.ai/wiste` (since 13 Dec 2026). Their footer links to `/info` (back to `/view`).
