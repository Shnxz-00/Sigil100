/**
 * Procedural cyber-sigil generator: mirrored, razor-tapered blades seeded by a
 * string, so every song gets its own stable mark. ViewBox: -100 -100 200 200.
 */
type P = [number, number];
type Blade = { p: [P, P, P, P]; w: number };

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => Math.max(-98, Math.min(98, v));
const xy = ([x, y]: P) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function pointOn([a, b, c, d]: Blade["p"], t: number): P {
  const u = 1 - t;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((i) => a[i] * k[0] + b[i] * k[1] + c[i] * k[2] + d[i] * k[3]) as P;
}

function bladePath({ p: [p0, p1, p2, p3], w }: Blade) {
  const len = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) || 1;
  const nx = -(p3[1] - p0[1]) / len;
  const ny = (p3[0] - p0[0]) / len;
  const off = ([x, y]: P, k: number): P => [x + nx * k, y + ny * k];
  return `M${xy(p0)}C${xy(off(p1, w))} ${xy(off(p2, w))} ${xy(p3)}C${xy(off(p2, -w * 0.1))} ${xy(off(p1, -w * 0.1))} ${xy(p0)}Z`;
}

const mirror = ({ p, w }: Blade): Blade => ({ p: p.map(([x, y]) => [-x, y]) as Blade["p"], w: -w });

const cache = new Map<string, string[]>();

export function sigilPaths(seed: string): string[] {
  const hit = cache.get(seed);
  if (hit) return hit;

  const r = seeded(seed);
  const rand = (lo: number, hi: number) => lo + r() * (hi - lo);
  const flip = () => (r() > 0.5 ? 1 : -1);
  // central spine
  const half: Blade[] = [{ p: [[0, -97], [3, -34], [3, 34], [0, 97]], w: rand(4, 6) }];

  // S-curved arms radiating from the core
  const arms = 2 + Math.floor(r() * 2);
  for (let i = 0; i < arms; i++) {
    const angle = ((-58 + (116 / (arms - 1)) * i + rand(-14, 14)) * Math.PI) / 180;
    const from: P = [0, Math.sin(angle) * rand(6, 24) + rand(-8, 8)];
    const length = rand(58, 92);
    const to: P = [clamp(Math.cos(angle) * length), clamp(from[1] + Math.sin(angle) * length)];
    const dx = (to[0] - from[0]) / length;
    const dy = (to[1] - from[1]) / length;
    const bend = rand(16, 34) * flip();
    const along = (t: number, k: number): P => [
      clamp(from[0] + (to[0] - from[0]) * t - dy * k),
      clamp(from[1] + (to[1] - from[1]) * t + dx * k),
    ];
    const arm: Blade["p"] = [from, along(0.28, bend), along(0.72, -bend * rand(0.5, 1)), to];
    half.push({ p: arm, w: rand(8, 13) });

    // hooked thorn peeling off the arm
    const root = pointOn(arm, rand(0.4, 0.72));
    const side = flip();
    const reach = rand(20, 36);
    const tip: P = [
      clamp(Math.abs(root[0] + dx * reach * 0.9 - dy * reach * side)),
      clamp(root[1] + dy * reach * 0.9 + dx * reach * side),
    ];
    const elbow: P = [clamp(root[0] + dx * reach), clamp(root[1] + dy * reach)];
    half.push({ p: [root, elbow, [(elbow[0] + tip[0]) / 2, (elbow[1] + tip[1]) / 2], tip], w: rand(5, 8) });
  }

  // one sweeping horn that crosses the arms
  const v = flip();
  half.push({
    p: [
      [0, v * rand(30, 62)],
      [rand(40, 66), v * rand(62, 92)],
      [rand(82, 97), v * rand(4, 34)],
      [rand(38, 82), -v * rand(62, 96)],
    ],
    w: rand(6, 10),
  });
  // inner fang
  half.push({
    p: [[0, -v * rand(46, 70)], [rand(14, 30), -v * rand(40, 62)], [rand(8, 22), -v * rand(8, 26)], [rand(24, 44), v * rand(10, 30)]],
    w: rand(4, 7),
  });
  // four-point core
  half.push({ p: [[0, -rand(20, 30)], [2, -6], [6, -2], [rand(22, 34), 0]], w: 0.5 });
  half.push({ p: [[0, rand(20, 30)], [2, 6], [6, 2], [rand(22, 34), 0]], w: -0.5 });

  const paths = half.flatMap((b) => [bladePath(b), bladePath(mirror(b))]);
  cache.set(seed, paths);
  return paths;
}
