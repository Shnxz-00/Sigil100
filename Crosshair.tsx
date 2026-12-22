import { useEffect, useRef } from "react";
import { useMediaQuery, useReducedMotionPref } from "../lib/hooks";

/**
 * Custom cursor: instant centre point + hairlines, with a thorned reticle that
 * trails on a spring. Only for real pointers; touch and reduced-motion keep the OS cursor.
 */
export function Crosshair() {
  const fine = useMediaQuery("(pointer: fine)");
  const reduced = useReducedMotionPref();
  const enabled = fine && !reduced;
  const root = useRef<HTMLDivElement>(null);
  const reticle = useRef<HTMLDivElement>(null);
  const shape = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const lineX = useRef<HTMLDivElement>(null);
  const lineY = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const html = document.documentElement;
    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let hint = "";
    let pressed = false;
    let frame = 0;

    const sync = () => {
      const scale = (hint ? 1.55 : 1) * (pressed ? 0.75 : 1);
      shape.current!.style.transform = `scale(${scale}) rotate(${hint ? 45 : 0}deg)`;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (x === -100) {
        rx = e.clientX;
        ry = e.clientY;
      }
      x = e.clientX;
      y = e.clientY;
      html.classList.add("has-crosshair");
      root.current!.style.opacity = "1";
      const hit = (e.target as Element | null)?.closest?.("[data-cursor], a, button, [role='button']");
      const next = hit ? (hit.getAttribute("data-cursor") ?? "OPEN") : "";
      if (next !== hint) {
        hint = next;
        sync();
      }
    };
    const down = () => ((pressed = true), sync());
    const up = () => ((pressed = false), sync());
    const leave = () => (root.current!.style.opacity = "0");

    const loop = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      dot.current!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      lineX.current!.style.transform = `translate3d(0, ${y}px, 0)`;
      lineY.current!.style.transform = `translate3d(${x}px, 0, 0)`;
      reticle.current!.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      label.current!.style.transform = `translate3d(${rx + 26}px, ${ry + 18}px, 0)`;
      const text = hint || `${Math.round(x)} : ${Math.round(y)}`;
      if (label.current!.textContent !== text) label.current!.textContent = text;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    html.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      html.removeEventListener("pointerleave", leave);
      html.classList.remove("has-crosshair");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] text-white opacity-0 mix-blend-difference">
      <div ref={lineX} className="absolute inset-x-0 top-0 h-px bg-white/15" />
      <div ref={lineY} className="absolute inset-y-0 left-0 w-px bg-white/15" />
      <div ref={dot} className="absolute left-0 top-0">
        <div className="size-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white" />
      </div>
      <div ref={reticle} className="absolute left-0 top-0">
        <div className="absolute -left-6 -top-6 size-12">
          <div ref={shape} className="size-full transition-transform duration-300 ease-[cubic-bezier(.3,1.6,.5,1)]">
            <svg viewBox="-24 -24 48 48" className="size-full" fill="currentColor">
              {[0, 90, 180, 270].map((a) => (
                <path key={a} transform={`rotate(${a})`} d="M0 -7C1 -14 3 -17 7 -20C3 -19 1 -20 0 -24C-1 -20 -3 -19 -7 -20C-3 -17 -1 -14 0 -7Z" />
              ))}
              <circle r="13" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="10 10.42" strokeDashoffset="-5" />
            </svg>
          </div>
        </div>
      </div>
      <div ref={label} className="absolute left-0 top-0 font-mono text-[9px] uppercase tracking-[0.2em]" />
    </div>
  );
}
