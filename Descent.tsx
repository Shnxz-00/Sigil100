/**
 * Scroll-driven 3D countdown: fly from #100 to #1 through a spiral of covers.
 * Transforms are written straight to the DOM; React only updates the HUD.
 */
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { accentOf, artistLine, coverUrl, tracks } from "../../lib/chart";
import { useReducedMotionPref } from "../../lib/hooks";
import { scrollToId } from "../../lib/scroll";
import { peekProps, usePeek } from "../TrackPeek";
import { Icon, Sigil } from "../ui";

const SPACING = 430;
const COUNTDOWN = [...tracks].reverse(); // #100 first, #1 last

export function Descent() {
  const peek = usePeek();
  const reduced = useReducedMotionPref();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const [current, setCurrent] = useState(tracks.length - 1);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.4 });
  const ringSpin = useTransform(progress, [0, 1], [0, 540]);
  const intro = useTransform(progress, [0, 0.04], [1, 0]);
  const bar = useTransform(progress, [0, 1], [0, 1]);

  const layout = useCallback(
    (p: number) => {
      const el = stage.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const camera = p * (COUNTDOWN.length - 1) * SPACING;
      const radius = Math.min(w, h) * 0.46;
      const stretch = w > h ? 1.45 : 0.85;

      cards.current.forEach((card, j) => {
        if (!card) return;
        const rel = camera - j * SPACING; // negative: still ahead
        if (rel > SPACING * 0.6 || rel < -SPACING * 13) {
          card.style.visibility = "hidden";
          return;
        }
        // the card arriving sits dead centre; far ones spiral, passed ones peel off quickly
        const away = rel < 0 ? (-rel / SPACING - 0.5) / 0.65 : (rel / SPACING - 0.12) / 0.3;
        const spread = reduced ? 0 : Math.max(0, Math.min(1, away));
        const angle = j * 2.39996; // golden angle keeps neighbours apart
        const x = Math.cos(angle) * radius * spread * stretch;
        const y = Math.sin(angle) * radius * spread * 0.9 - h * 0.07;
        const opacity = rel > 0 ? 1 - rel / (SPACING * 0.6) : 1 + rel / (SPACING * 13);
        card.style.visibility = "visible";
        card.style.opacity = opacity.toFixed(3);
        card.style.pointerEvents = opacity > 0.3 ? "auto" : "none";
        card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${rel}px) rotateY(${-Math.cos(angle) * 28 * spread}deg) rotateX(${Math.sin(angle) * 18 * spread}deg)`;
        const img = card.querySelector<HTMLImageElement>("img[data-src]");
        if (img) {
          img.src = img.dataset.src!; // load covers only as they approach
          img.removeAttribute("data-src");
        }
      });

      // name the card arriving in the centre, not the one already peeling away
      const at = Math.max(0, Math.min(COUNTDOWN.length - 1, Math.floor(camera / SPACING + 0.72)));
      setCurrent(tracks.length - 1 - at);
    },
    [reduced],
  );

  useMotionValueEvent(progress, "change", layout);

  useEffect(() => {
    // only lay out (and start loading images) once the section is close
    const io = new IntersectionObserver(([e]) => e.isIntersecting && layout(progress.get()), { rootMargin: "60% 0px" });
    const onResize = () => layout(progress.get());
    if (section.current) io.observe(section.current);
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [layout, progress]);

  const track = tracks[current];

  return (
    <section id="descent" ref={section} className="relative h-[800vh]" aria-label="3D countdown from 100 to 1">
      <div ref={stage} className="sticky top-0 h-svh overflow-clip [perspective:900px]">
        <div
          className="pointer-events-none absolute inset-0 transition-[background] duration-700"
          style={{ background: `radial-gradient(60% 55% at 50% 45%, ${accentOf(track.palette)}40, transparent 70%)` }}
        />
        <motion.div style={{ rotate: ringSpin }} className="pointer-events-none absolute inset-0 grid place-items-center">
          <Sigil seed={track.id} className="size-[118vmin] text-ink/[0.07]" />
        </motion.div>

        <motion.div style={{ opacity: intro }} className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-bg from-55% to-transparent pb-14 pt-20 text-center">
          <h2 className="chrome-text font-display text-6xl md:text-7xl">The Descent</h2>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.35em] text-dim">Scroll to fall from 100 to 1</p>
        </motion.div>

        <div className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
          {COUNTDOWN.map((t, j) => (
            <button
              key={t.id}
              ref={(el) => {
                cards.current[j] = el;
              }}
              {...peekProps(peek, t.rank - 1)}
              className="group invisible absolute left-1/2 top-1/2 w-[min(42vmin,330px)] min-w-[180px]"
            >
              <span className="block border border-white/20 bg-black p-1.5 shadow-[0_30px_80px_rgb(0_0_0/0.55)] transition-transform duration-300 group-hover:scale-105">
                <img data-src={coverUrl(t)} alt="" crossOrigin="anonymous" draggable={false} decoding="async" className="aspect-square w-full object-cover" style={{ background: t.palette[0] }} />
                <span className="mt-1.5 flex">
                  {t.palette.map((c, i) => (
                    <span key={i} className="h-1.5 flex-1" style={{ background: c }} />
                  ))}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 px-4 text-center" aria-live="off">
          <p className="chrome-text font-display text-[clamp(4rem,15vmin,9rem)] leading-none tabular-nums">#{track.rank}</p>
          <motion.div key={track.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mx-auto line-clamp-1 max-w-2xl text-lg font-semibold [text-shadow:0_2px_14px_var(--bg)] md:text-2xl">{track.title}</p>
            <p className="line-clamp-1 text-sm text-dim [text-shadow:0_2px_14px_var(--bg)]">{artistLine(track)}</p>
          </motion.div>
        </div>

        <div className="pointer-events-none absolute right-4 top-1/2 h-[46vh] w-px -translate-y-1/2 bg-line">
          <motion.div style={{ scaleY: bar }} className="h-full w-px origin-top bg-accent" />
        </div>
        <button onClick={() => scrollToId("crown")} className="group glass absolute bottom-4 right-3 z-30 hidden items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold md:flex">
          Skip the fall <Icon name="down" className="size-4" />
        </button>
      </div>
    </section>
  );
}
