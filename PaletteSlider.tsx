/**
 * All 100 songs as palette cards on an endless, virtualised coverflow.
 * Drag / horizontal wheel / arrows to move, or jump by rank range.
 */
import { animate, motion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { artistLine, duration, tracks } from "../../lib/chart";
import { mod, useElementSize, useOnScreen, useReducedMotionPref } from "../../lib/hooks";
import { cn } from "../../utils/cn";
import { peekProps, usePeek } from "../TrackPeek";
import { Cover, Icon, SectionHeading, Sigil } from "../ui";

const GAP = 20;
const COUNT = tracks.length;
const RANGES = Array.from({ length: Math.ceil(COUNT / 10) }, (_, i) => `${i * 10 + 1}–${Math.min(COUNT, i * 10 + 10)}`);

export function PaletteSlider() {
  const peek = usePeek();
  const reduced = useReducedMotionPref();
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(viewport);
  const onScreen = useOnScreen(viewport, "200px");

  const cardW = width < 640 ? 196 : 240;
  const step = cardW + GAP;
  const pad = width < 640 ? 16 : 48;

  // all motion lives in refs; React only re-renders when the visible window changes
  const offset = useRef<number | null>(null);
  const velocity = useRef(0);
  const hovering = useRef(false);
  const dragging = useRef(false);
  const swallowClick = useRef(false);
  const jump = useRef<{ stop: () => void } | null>(null);
  const [first, setFirst] = useState(-1);
  const [range, setRange] = useState(0);
  const visible = width ? Math.ceil(width / step) + 3 : 8;

  const paint = useCallback(() => {
    if (!rail.current || !width || offset.current === null) return;
    for (const node of rail.current.children as HTMLCollectionOf<HTMLElement>) {
      const x = Number(node.dataset.k) * step - offset.current;
      const n = Math.max(-1.4, Math.min(1.4, (x + cardW / 2 - width / 2) / (width / 2)));
      node.style.transform = `translate3d(${x}px, 0, ${-Math.abs(n) * 110}px) rotateY(${-n * 24}deg)`;
    }
    setFirst(Math.floor(offset.current / step) - 1);
    setRange(Math.floor(mod(Math.round((offset.current + pad) / step), COUNT) / 10));
  }, [width, step, cardW, pad]);

  // keep the same leading card when the layout changes
  const previous = useRef({ step: 0, pad: 0 });
  useLayoutEffect(() => {
    if (!width) return;
    const p = previous.current;
    const lead = offset.current === null || !p.step ? 0 : Math.round((offset.current + p.pad) / p.step);
    offset.current = lead * step - pad;
    previous.current = { step, pad };
    paint();
  }, [width, step, pad, paint]);

  useLayoutEffect(paint, [first, paint]);

  useEffect(() => {
    if (!onScreen) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (offset.current !== null && !dragging.current) {
        if (Math.abs(velocity.current) > 8) {
          offset.current += velocity.current * dt;
          velocity.current *= Math.exp(-dt * 3.4);
        } else if (!reduced && !hovering.current && !jump.current && !peek.isOpen()) {
          offset.current += 24 * dt; // idle drift
        }
      }
      paint();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [onScreen, paint, peek, reduced]);

  const glideTo = useCallback(
    (target: number) => {
      jump.current?.stop();
      velocity.current = 0;
      peek.close();
      const controls = animate(offset.current ?? 0, target, {
        type: "spring",
        duration: reduced ? 0.01 : 1.2,
        bounce: 0.14,
        onUpdate: (v) => {
          offset.current = v;
          paint();
        },
        onComplete: () => (jump.current = null),
      });
      jump.current = controls;
    },
    [paint, peek, reduced],
  );

  const jumpToRange = (i: number) => {
    const lead = Math.round(((offset.current ?? 0) + pad) / step);
    const delta = mod(i * 10 - lead + COUNT / 2, COUNT) - COUNT / 2; // shortest way round
    glideTo((lead + delta) * step - pad);
  };
  const page = (dir: number) => {
    const per = Math.max(1, Math.floor((width - pad) / step));
    const lead = Math.round(((offset.current ?? 0) + pad) / step);
    glideTo((lead + dir * per) * step - pad);
  };

  // horizontal wheel / trackpad; vertical scrolling is left to the page
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault();
      jump.current?.stop();
      jump.current = null;
      peek.close();
      offset.current = (offset.current ?? 0) + (e.deltaX || e.deltaY);
      paint();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [paint, peek]);

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0 || offset.current === null) return;
    jump.current?.stop();
    jump.current = null;
    dragging.current = true;
    velocity.current = 0;
    const startX = e.clientX;
    const startOffset = offset.current;
    let lastX = startX;
    let lastT = e.timeStamp;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (!moved && Math.abs(dx) > 6) {
        moved = true;
        peek.close();
      }
      if (!moved) return;
      offset.current = startOffset - dx;
      velocity.current = (-(ev.clientX - lastX) / Math.max(8, ev.timeStamp - lastT)) * 1000;
      lastX = ev.clientX;
      lastT = ev.timeStamp;
    };
    const end = () => {
      dragging.current = false;
      if (moved) {
        swallowClick.current = true;
        setTimeout(() => (swallowClick.current = false), 0);
      }
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <section id="palettes" className="relative py-24 md:py-32">
      <SectionHeading kicker="Hover slider · endless" title="The Palettes">
        Every song, pressed into the five colours of its cover. Drag sideways forever, or jump to a rank range.
      </SectionHeading>

      <div
        ref={viewport}
        data-cursor="DRAG"
        role="group"
        aria-roledescription="carousel"
        aria-label="All songs by rank"
        onPointerDown={startDrag}
        onPointerEnter={(e) => e.pointerType === "mouse" && (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
        onKeyDown={(e) => (e.key === "ArrowRight" ? page(1) : e.key === "ArrowLeft" ? page(-1) : null)}
        onFocus={(e) => {
          hovering.current = true;
          const node = (e.target as HTMLElement).closest<HTMLElement>("[data-k]");
          if (!node || !(e.target as HTMLElement).matches(":focus-visible")) return;
          const x = Number(node.dataset.k) * step - (offset.current ?? 0);
          if (x < 0 || x + cardW > width) glideTo(Number(node.dataset.k) * step - pad);
        }}
        onBlur={() => (hovering.current = false)}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="relative mt-12 h-[430px] touch-pan-y select-none overflow-clip [perspective:1100px] sm:h-[490px]"
      >
        <div ref={rail} className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]">
          {width > 0 &&
            Array.from({ length: visible }, (_, i) => first + i).map((k) => {
              const index = mod(k, COUNT);
              const t = tracks[index];
              return (
                <div key={k} data-k={k} className="pointer-events-auto absolute left-0 top-5" style={{ width: cardW }}>
                  <button
                    {...peekProps(peek, index)}
                    className="group block w-full text-left transition-transform duration-500 ease-[cubic-bezier(.3,1.5,.5,1)] hover:-translate-y-4 hover:scale-[1.04]"
                  >
                    <div className="cut relative overflow-hidden text-white" style={{ background: `linear-gradient(165deg, ${t.palette[0]}, ${t.palette[1]} 55%, #07070a)` }}>
                      <div className="relative aspect-square overflow-hidden">
                        <Cover track={t} className="size-full transition-transform duration-700 group-hover:scale-110" />
                        <span className="absolute -bottom-3 left-2 font-display text-7xl leading-none [text-shadow:0_4px_18px_rgb(0_0_0/0.9)] sm:text-8xl">
                          {t.rank}
                        </span>
                      </div>
                      <div className="bg-gradient-to-b from-black/45 to-black/85 p-3 pt-5">
                        <h3 className="line-clamp-1 text-[15px] font-semibold">{t.title}</h3>
                        <p className="line-clamp-1 text-xs text-white/70">{artistLine(t)}</p>
                        <div className="mt-3 flex h-7 overflow-hidden">
                          {t.palette.map((c, j) => (
                            <span key={j} className="flex-1 transition-[flex-grow] duration-300 group-hover:first:grow-[2]" style={{ background: c }} />
                          ))}
                        </div>
                        <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-white/60">
                          <span>
                            {duration(t.ms)}
                            {t.explicit && " · E"}
                          </span>
                          <Sigil seed={t.id} className="size-8 text-white/80 transition-transform duration-700 group-hover:rotate-180" />
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      <div className="mx-auto mt-4 flex max-w-5xl items-center gap-2 px-3">
        <button onClick={() => page(-1)} aria-label="Previous songs" className="group glass grid size-10 shrink-0 place-items-center rounded-full">
          <Icon name="left" />
        </button>
        <div className="glass grid flex-1 grid-cols-5 gap-0.5 rounded-3xl p-1 md:grid-cols-10 md:rounded-full" role="group" aria-label="Jump to rank range">
          {RANGES.map((label, i) => (
            <button
              key={label}
              onClick={() => jumpToRange(i)}
              aria-pressed={range === i}
              className={cn("relative rounded-full py-2 font-mono text-[11px] transition-colors", range === i ? "text-white" : "text-dim hover:text-ink")}
            >
              {range === i && (
                <motion.span layoutId="range-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", bounce: 0.35, duration: 0.5 }} />
              )}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
        <button onClick={() => page(1)} aria-label="Next songs" className="group glass grid size-10 shrink-0 place-items-center rounded-full">
          <Icon name="right" />
        </button>
      </div>
    </section>
  );
}
