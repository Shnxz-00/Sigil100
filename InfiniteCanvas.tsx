/**
 * Endless pannable wall: the chart laid out 10×10 and tiled in every direction.
 * Only the visible cells exist in the DOM.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { tracks } from "../../lib/chart";
import { mod, useElementSize, useOnScreen, useReducedMotionPref } from "../../lib/hooks";
import { lockScroll } from "../../lib/scroll";
import { cn } from "../../utils/cn";
import { peekProps, usePeek } from "../TrackPeek";
import { Cover, Icon, SectionHeading } from "../ui";

export function InfiniteCanvas() {
  const peek = usePeek();
  const reduced = useReducedMotionPref();
  const viewport = useRef<HTMLDivElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const { width, height } = useElementSize(viewport);
  const onScreen = useOnScreen(viewport, "150px");
  const cell = width < 640 ? 128 : 184;
  const step = cell + 16;

  const cam = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const origin = useRef<{ x: number; y: number } | null>(null);
  const hovering = useRef(false);
  const dragging = useRef(false);
  const swallowClick = useRef(false);
  const [view, setView] = useState("0,0,0,0");
  const [full, setFull] = useState(false);

  const paint = useCallback(() => {
    if (!plane.current || !width) return;
    const { x, y } = cam.current;
    plane.current.style.transform = `translate3d(${-x}px, ${-y}px, 0)`;
    setView(
      [Math.floor(x / step) - 1, Math.floor((x + width) / step) + 1, Math.floor(y / step) - 2, Math.floor((y + height) / step) + 1].join(),
    );
    if (coords.current && origin.current) {
      coords.current.textContent = `x ${Math.round(x - origin.current.x)} · y ${Math.round(y - origin.current.y)}`;
    }
  }, [width, height, step]);

  // start with #1 dead centre
  const recentre = useCallback(() => {
    origin.current = { x: -(width - cell) / 2, y: -(height - cell) / 2 };
    Object.assign(cam.current, origin.current, { vx: 0, vy: 0 });
    paint();
  }, [width, height, cell, paint]);
  useEffect(() => {
    if (width) recentre();
  }, [width, height, recentre]);

  useEffect(() => {
    if (!onScreen) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = cam.current;
      if (!dragging.current) {
        if (Math.hypot(c.vx, c.vy) > 6) {
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          const decay = Math.exp(-dt * 3.2);
          c.vx *= decay;
          c.vy *= decay;
        } else if (!reduced && !hovering.current && !peek.isOpen()) {
          c.x += 11 * dt;
          c.y += 7 * dt;
        }
      }
      paint();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [onScreen, paint, peek, reduced]);

  // wheel: pans both axes in fullscreen, only sideways when embedded in the page
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!full && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      peek.close();
      cam.current.x += e.deltaX;
      cam.current.y += full ? e.deltaY : 0;
      paint();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [full, paint, peek]);

  useEffect(() => {
    if (!full) return;
    lockScroll(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !peek.isOpen() && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [full, peek]);

  const startDrag = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest("[data-hud]")) return;
    dragging.current = true;
    const c = cam.current;
    c.vx = c.vy = 0;
    const start = { px: e.clientX, py: e.clientY, x: c.x, y: c.y };
    let last = { px: e.clientX, py: e.clientY, t: e.timeStamp };
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - start.px, ev.clientY - start.py) > 6) {
        moved = true;
        peek.close();
      }
      if (!moved) return;
      c.x = start.x - (ev.clientX - start.px);
      c.y = start.y - (ev.clientY - start.py);
      const dt = Math.max(8, ev.timeStamp - last.t) / 1000;
      c.vx = -(ev.clientX - last.px) / dt;
      c.vy = -(ev.clientY - last.py) / dt;
      last = { px: ev.clientX, py: ev.clientY, t: ev.timeStamp };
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

  const onKeyDown = (e: React.KeyboardEvent) => {
    const push: Record<string, [number, number]> = { ArrowLeft: [-700, 0], ArrowRight: [700, 0], ArrowUp: [0, -700], ArrowDown: [0, 700] };
    if (!push[e.key]) return;
    e.preventDefault();
    [cam.current.vx, cam.current.vy] = push[e.key];
  };

  const lean = (e: React.PointerEvent) => {
    if (reduced || e.pointerType !== "mouse" || !tilt.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    tilt.current.style.transform = `rotateX(${ny * -7}deg) rotateY(${nx * 7}deg) scale(1.06)`;
  };

  const [c0, c1, r0, r1] = view.split(",").map(Number);
  const cells: [number, number][] = [];
  if (width) for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) cells.push([c, r]);

  return (
    <section id="canvas" className="relative py-24 md:py-32">
      <SectionHeading kicker="Infinite canvas" title="The Endless Wall">
        No edges, no end. Drag in any direction; the hundred repeat forever.
      </SectionHeading>

      <div
        ref={viewport}
        tabIndex={0}
        role="application"
        aria-label="Infinite wall of covers. Use arrow keys to pan."
        data-cursor="DRAG"
        onPointerDown={startDrag}
        onPointerMove={lean}
        onPointerEnter={(e) => e.pointerType === "mouse" && (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
        onKeyDown={onKeyDown}
        onClickCapture={(e) => {
          if (swallowClick.current) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className={cn(
          "select-none overflow-clip bg-raise [perspective:1200px]",
          full ? "fixed inset-0 z-[55] touch-none" : "relative mt-12 h-[82svh] touch-pan-y border-y border-line",
        )}
      >
        <div ref={tilt} className="absolute inset-0 transition-transform duration-500 ease-out">
          <div ref={plane} className="absolute left-0 top-0 will-change-transform">
            {cells.map(([c, r]) => {
              const index = (mod(r, 10) * 10 + mod(c, 10)) % tracks.length;
              const t = tracks[index];
              return (
                <button
                  key={`${c}:${r}`}
                  {...peekProps(peek, index)}
                  tabIndex={-1}
                  className="group absolute overflow-hidden bg-black"
                  style={{ left: c * step, top: r * step + mod(c, 2) * (step / 2), width: cell, height: cell }}
                >
                  <Cover track={t} className="size-full transition duration-500 group-hover:scale-110 group-hover:saturate-150" />
                  <span className="absolute bottom-0 left-2 font-display text-3xl text-white [text-shadow:0_2px_10px_#000]">{t.rank}</span>
                  <span className="absolute inset-0 border border-transparent transition-colors group-hover:border-accent" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_130px_40px_var(--bg)]" />
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
          <p className="glass rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-widest">
            <span ref={coords}>x 0 · y 0</span>
          </p>
          <div className="pointer-events-auto flex gap-2">
            <button onClick={recentre} className="group glass rounded-full px-4 py-2 text-xs font-semibold">
              Find #1
            </button>
            <button onClick={() => setFull((v) => !v)} className="group glass flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold">
              <Icon name={full ? "close" : "expand"} className="size-4" />
              {full ? "Exit" : "Fullscreen"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
