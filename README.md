# SIGIL/100

A 100-song chart showcase in cyber-sigil / liquid-chrome style. React, Vite, Tailwind, Motion, Lenis and two hand-written WebGL2 shaders.

## Run

```bash
npm install
npm run dev
npm run build      # -> dist/ (single inlined index.html + 404.html, sw.js, _headers)
```

## Update the chart

```bash
node scripts/update-chart.mjs "https://open.spotify.com/playlist/<id>"
npm run build
```

No API key needed. It reads Spotify's public embed pages, which are not a documented API and could change.
The first 100 tracks are used. `public/404.html` is independent of the chart.

## Deploy

`netlify.toml` and `vercel.json` build and then run `scripts/harden-csp.mjs`, which replaces
`'unsafe-inline'` scripts with SHA-256 hashes. On Cloudflare Pages, use this build command:
`npm run build && node scripts/harden-csp.mjs`. Serve from the domain root.

## Security and caching

- No logins, cookies, analytics or secrets. Third parties contacted: `i.scdn.co` (covers) and `lrclib.net` (lyric previews).
- CSP in `index.html`; HSTS, anti-framing and other headers in `public/_headers` and `vercel.json`.
- `public/sw.js`: page is network-first with offline fallback; up to 300 covers are cache-first.
  Bump `VERSION` there to drop old caches.

## Before a public launch

- **Lyrics** come from LRCLIB, a community database that is not a licensed lyrics provider.
  Use a licensed one (e.g. Musixmatch, behind a small server so the key stays private) or remove the preview.
- **Spotify content**: check Spotify's developer and design terms for showing its metadata and artwork.
