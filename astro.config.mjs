import { defineConfig } from 'astro/config';

// Pages are fully prerendered; /api is implemented with Vercel Functions.
export default defineConfig({
  output: 'static',
  trailingSlash: 'never',
  // The CSP in vercel.json allows only external scripts, so Vite must never inline them.
  vite: { build: { cssMinify: 'esbuild', assetsInlineLimit: 0 } },
});
