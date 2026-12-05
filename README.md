# Lu creator funnel

Production: https://ludonio.vip (routes `/`, `/me`, `/lu`, `/hey`, `/more`, `/go/lu`, `/privacy-policy`, `/privacy`, `/stats`).

## Configuration (`config/site.config.json`)

- `url_destinazione`: destination of the "chat with me" button (Bouncy). The 18+ check is done by the destination, not by this site.
- `foto_a`, `foto_b`: photos in `public/`.
- `apri_nel_browser`: shows the "Open in your browser" card inside Instagram (`public/inapp.js`). The card cannot be closed. Set to `false` to switch it off.
- `email_contatto`: replace the placeholder before publishing; the privacy page hides `@example.com` addresses.

## Rules

- The Content-Security-Policy allows no inline scripts. Keep `assetsInlineLimit: 0`.
- Serve the same pages and links to every visitor. No bot or reviewer filtering: Meta treats it as cloaking.

## Test pages

- `/hey` and `/more`: copies of the two pages on two new, separate addresses. The button on `/more` leads to a YouTube video, to test whether Instagram keeps the link when the destination is harmless.
- The test pages show no social links, and their footer links to `/privacy`, a privacy page that names no company or service. The other pages are unchanged.

## Statistics

- Visits are counted with Vercel Web Analytics (no cookies).
- `/stats`: password-protected summary. The data in `public/stats/data.json` is encrypted with `tools/make-stats.mjs`.
