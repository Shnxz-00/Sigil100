#!/usr/bin/env node
/**
 * Regenerates src/data/chart.json from a public Spotify playlist.
 *
 *   node scripts/update-chart.mjs                      # default playlist
 *   node scripts/update-chart.mjs <playlist link|uri>  # any public playlist
 *
 * No API key or login: it reads Spotify's public embed pages, then derives a
 * 5-colour palette from each cover. Run `npm run build` afterwards.
 */
import { mkdir, writeFile } from "node:fs/promises";
import jpeg from "jpeg-js";

const DEFAULT_PLAYLIST = "https://open.spotify.com/playlist/6UeSakyzhiEt4NB3UAd6NQ";
const ID = /^[A-Za-z0-9]{22}$/;
const COVER_ID = /^[a-f0-9]{40}$/;
const OUT = new URL("../src/data/chart.json", import.meta.url);

function parsePlaylistId(input) {
  // Strict allow-list so the script can never be pointed at another host.
  const match = input.match(
    /^(?:https:\/\/open\.spotify\.com\/(?:embed\/)?playlist\/|spotify:playlist:)?([A-Za-z0-9]{22})(?:\?[^\s]*)?$/,
  );
  if (!match) throw new Error(`Not a Spotify playlist link: ${input}`);
  return match[1];
}

async function get(url, tries = 4) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (chart-snapshot)" },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } catch (err) {
      if (attempt >= tries) throw new Error(`${url} -> ${err.message}`);
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    }
  }
}

async function embedEntity(kind, id) {
  const html = await (await get(`https://open.spotify.com/embed/${kind}/${id}`)).text();
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  const entity = match && JSON.parse(match[1])?.props?.pageProps?.state?.data?.entity;
  if (!entity) throw new Error(`No embed data for ${kind} ${id}`);
  return entity;
}

const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const dist = (a, b) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;

/** Small k-means with farthest-point seeding, so palettes stay varied. */
function palette(buffer, k = 5) {
  const { data } = jpeg.decode(buffer, { useTArray: true });
  const px = [];
  for (let i = 0; i < data.length; i += 4) px.push([data[i], data[i + 1], data[i + 2]]);
  const mean = (list) => [0, 1, 2].map((c) => list.reduce((s, p) => s + p[c], 0) / list.length);

  const centers = [mean(px)];
  const nearest = px.map((p) => dist(p, centers[0]));
  while (centers.length < k) {
    let far = 0;
    for (let i = 1; i < px.length; i++) if (nearest[i] > nearest[far]) far = i;
    centers.push(px[far]);
    px.forEach((p, i) => (nearest[i] = Math.min(nearest[i], dist(p, px[far]))));
  }

  let groups = [];
  for (let iter = 0; iter < 14; iter++) {
    groups = centers.map(() => []);
    for (const p of px) {
      let best = 0;
      for (let c = 1; c < k; c++) if (dist(p, centers[c]) < dist(p, centers[best])) best = c;
      groups[best].push(p);
    }
    groups.forEach((g, c) => g.length && (centers[c] = mean(g)));
  }
  return centers
    .map((c, i) => ({ c, n: groups[i].length }))
    .sort((a, b) => b.n - a.n)
    .map((x) => hex(x.c));
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

const playlistId = parsePlaylistId(process.argv[2] ?? DEFAULT_PLAYLIST);
const playlist = await embedEntity("playlist", playlistId);
const list = playlist.trackList.slice(0, 100);
console.log(`Playlist "${playlist.name}" by ${playlist.subtitle}: ${list.length} tracks`);

const tracks = await mapLimit(list, 6, async (row, index) => {
  const id = row.uri.split(":")[2];
  if (!ID.test(id)) throw new Error(`Bad track id at rank ${index + 1}`);
  const t = await embedEntity("track", id);
  const images = t.visualIdentity?.image ?? [];
  const cover = images.find((i) => i.maxWidth === 300)?.url.split("/").pop();
  const thumb = images.find((i) => i.maxWidth === 64)?.url.split("/").pop();
  if (!COVER_ID.test(cover ?? "") || !COVER_ID.test(thumb ?? "")) {
    throw new Error(`Missing cover art at rank ${index + 1} (${t.name})`);
  }
  const art = await (await get(`https://i.scdn.co/image/${thumb}`)).arrayBuffer();
  return {
    rank: index + 1,
    id,
    title: t.name,
    artists: t.artists.map((a) => ({ name: a.name, id: String(a.uri).split(":")[2] })),
    ms: t.duration,
    explicit: Boolean(t.isExplicit),
    released: t.releaseDate?.isoString?.slice(0, 10) ?? null,
    cover,
    palette: palette(Buffer.from(art)),
  };
});

const chart = {
  playlistId,
  name: playlist.name,
  owner: playlist.subtitle,
  fetchedAt: new Date().toISOString().slice(0, 10),
  tracks,
};

await mkdir(new URL("./", OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(chart) + "\n");
console.log(`Wrote ${tracks.length} tracks to src/data/chart.json`);
