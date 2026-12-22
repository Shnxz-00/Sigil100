/**
 * Top ten along an SVG path that draws itself with scroll. A sigil rides the tip
 * (kept at mid-screen) and lettering slides along the curve.
 */
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { artistLine, tracks } from "../../lib/chart";
import { useElementSize } from "../../lib/hooks";
import { cn } from "../../utils/cn";
import { peekProps, usePeek } from "../TrackPeek";
import { Cover, Icon, SectionHeading, Sigil } from "../ui";

const TOP = tracks.slice(0, 10);
const LETTERS = "THE CROWN PATH  ✦  TOP TEN  ✦  ".repeat(12);

export function CrownPath() {
  const peek = usePeek();
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const orb = useRef<HTMLDivElement>(null);
  const words = useRef<SVGTextPathElement>(null);
  const samples = useRef<{ l: number; x: number; y: number }[]>([]);
  const [reached, setReached] = useState(0);

  const { width } = useElementSize(box);
  const narrow = width < 640;
  const gap = narrow ? 250 : 320;
  const height = gap * TOP.length + 90;

  const points = useMemo(
    () => TOP.map((_, i) => ({ x: width * (i % 2 ? (narrow ? 0.68 : 0.73) : narrow ? 0.32 : 0.27), y: 170 + i * gap })),
    [width, gap, narrow],
  );

  const d = useMemo(() => {
    let prev = { x: width / 2, y: 0 };
    let path = `M ${prev.x} 0`;
    for (const p of points) {
      const lift = (p.y - prev.y) * 0.6;
      path += ` C ${prev.x} ${prev.y + lift}, ${p.x} ${p.y - lift}, ${p.x} ${p.y}`;
      prev = p;
    }
    return `${path} C ${prev.x} ${prev.y + 110}, ${width / 2} ${height - 110}, ${width / 2} ${height}`;
  }, [points, width, height]);

  const { scrollYProgress } = useScroll({ target: box, offset: ["start center", "end center"] });

  const draw = useCallback(
    (p: number) => {
      const list = samples.current;
      const path = line.current;
      if (!list.length || !path || !orb.current) return;
      const y = p * height;
      // the path only ever travels downward, so binary-search the tip by height
      let lo = 0;
      let hi = list.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid].y < y) lo = mid + 1;
        else hi = mid;
      }
      const tip = list[lo];
      const total = list[list.length - 1].l;
      path.style.strokeDasharray = `${total}`;
      path.style.strokeDashoffset = `${total - tip.l}`;
      orb.current.style.transform = `translate3d(${tip.x}px, ${tip.y}px, 0)`;
      words.current?.setAttribute("startOffset", `${p * 18 - 18}%`);
      setReached(points.filter((pt) => pt.y <= y + 90).length);
    },
    [height, points],
  );

  useEffect(() => {
    const path = line.current;
    if (!path || !width) return;
    const total = path.getTotalLength();
    samples.current = Array.from({ length: 601 }, (_, i) => {
      const l = (total * i) / 600;
      const { x, y } = path.getPointAtLength(l);
      return { l, x, y };
    });
    draw(scrollYProgress.get());
  }, [d, width, draw, scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", draw);

  return (
    <section id="crown" className="relative overflow-clip py-24 md:py-32">
      <SectionHeading kicker="Follow the line" title="The Crown Path">
        The ten that rule right now. Scroll and the sigil carries you from the throne down.
      </SectionHeading>

      <div ref={box} className="relative mx-auto mt-10 max-w-5xl" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} className="absolute inset-0 overflow-visible" aria-hidden="true">
            <path d={d} fill="none" className="stroke-line" strokeWidth={1} strokeDasharray="3 9" />
            <path id="crown-route" ref={line} d={d} fill="none" className="stroke-ink" strokeWidth={2.5} strokeLinecap="round" />
            <text className="fill-ink/25 font-display text-xl tracking-[0.3em]" dy={-10}>
              <textPath ref={words} href="#crown-route">
                {LETTERS}
              </textPath>
            </text>
          </svg>
        )}

        {width > 0 &&
          TOP.map((t, i) => {
            const on = i < reached;
            return (
              <div key={t.id} className="absolute" style={{ left: points[i].x, top: points[i].y }}>
                <motion.button
                  {...peekProps(peek, i)}
                  initial={false}
                  animate={{ scale: on ? 1 : 0.7, opacity: on ? 1 : 0.3, filter: on ? "grayscale(0)" : "grayscale(1)" }}
                  transition={{ type: "spring", bounce: 0.5, duration: 0.9 }}
                  className="group absolute flex w-44 -translate-x-1/2 -translate-y-1/2 flex-col items-center sm:w-64"
                >
                  <span className="relative">
                    <Cover
                      track={t}
                      size={i === 0 ? "lg" : "md"}
                      className={cn(
                        "rounded-full border-4 border-bg outline outline-1 outline-ink/40 transition-transform duration-700 group-hover:rotate-[25deg] group-hover:scale-105",
                        i === 0 ? "size-40 sm:size-56" : "size-28 sm:size-40",
                      )}
                    />
                    <span className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/50 bg-bg" />
                    <span className="chrome-text absolute -left-5 -top-7 font-display text-6xl sm:text-7xl">{t.rank}</span>
                    {i === 0 && <Icon name="crown" className="absolute -top-9 left-1/2 size-9 -translate-x-1/2 text-accent" />}
                  </span>
                  <span className="mt-2 line-clamp-1 rounded bg-bg/80 px-2 text-center text-sm font-semibold sm:text-base">{t.title}</span>
                  <span className="line-clamp-1 rounded bg-bg/80 px-2 text-center text-xs text-dim">{artistLine(t)}</span>
                </motion.button>
              </div>
            );
          })}

        <div ref={orb} className="pointer-events-none absolute left-0 top-0 z-10" aria-hidden="true">
          <div className="grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-white shadow-[0_0_36px_8px_color-mix(in_srgb,var(--accent)_55%,transparent)]">
            <Sigil seed="crown-orb" className="size-9 [animation:spin-slow_5s_linear_infinite]" />
          </div>
        </div>
      </div>
    </section>
  );
}
