import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { coverUrl, tracks } from "../lib/chart";
import { lockScroll } from "../lib/scroll";
import { sigilPaths } from "../lib/sigil";

const PATHS = sigilPaths("SIGIL/100");
const WAVE = `M-300 0 ${"q50 -11 100 0 t100 0 ".repeat(4)}V240 H-300 Z`;

/** Liquid-filling sigil. Progress follows real cover + font loading, capped at 5s. */
export function Loader({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    lockScroll(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const first = tracks.slice(0, 16);
    let loaded = 0;
    const total = first.length + 1;
    const tick = () => loaded++;
    first.forEach((t) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = img.onerror = tick;
      img.src = coverUrl(t);
    });
    document.fonts.ready.then(tick);

    const start = performance.now();
    let shown = 0;
    let frame = 0;
    let doneTimer = 0;
    const step = (now: number) => {
      const elapsed = now - start;
      const target = Math.max(Math.min(loaded / total, elapsed / (reduced ? 300 : 1900)), Math.min(1, elapsed / 5000));
      shown += (target - shown) * 0.12;
      if (shown > 0.993) {
        setProgress(100);
        doneTimer = window.setTimeout(onDone, reduced ? 0 : 320);
        return;
      }
      setProgress(shown * 100);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(doneTimer);
      lockScroll(false);
    };
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-bg"
      exit={{ y: "-108%" }}
      transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
      role="progressbar"
      aria-label="Loading SIGIL/100"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg viewBox="-105 -105 210 210" className="size-56 text-ink md:size-72" aria-hidden="true">
        <defs>
          <clipPath id="loader-clip">
            {PATHS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </clipPath>
          <linearGradient id="loader-chrome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.22" stopColor="#8b8ea3" />
            <stop offset="0.3" stopColor="#f4f5fb" />
            <stop offset="0.55" stopColor="#ff3355" />
            <stop offset="1" stopColor="#4a0010" />
          </linearGradient>
        </defs>
        {PATHS.map((d, i) => (
          <motion.path
            key={i}
            d={d}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.6}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.55 }}
            transition={{ duration: 1.3, delay: i * 0.025, ease: "easeInOut" }}
          />
        ))}
        <g clipPath="url(#loader-clip)">
          <g style={{ transform: `translateY(${102 - progress * 2.1}px)` }}>
            <path d={WAVE} fill="url(#loader-chrome)" style={{ animation: "wave-x 1.1s linear infinite" }} />
          </g>
        </g>
      </svg>
      <p className="chrome-text mt-4 font-display text-7xl tabular-nums">{Math.round(progress)}</p>
      <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-dim">Forging {tracks.length} sigils</p>

      {/* dripping edge that trails the curtain as it lifts */}
      <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="absolute left-0 top-full h-[8vh] w-full fill-bg" aria-hidden="true">
        <path d="M0 0H1200V10C1150 10 1140 62 1112 62S1080 14 1020 14 960 40 900 38 850 8 780 10 735 86 712 86 690 12 610 12 540 52 480 48 420 8 340 12 300 70 276 70 250 14 180 16 110 44 70 36 30 8 0 10Z" />
      </svg>
    </motion.div>
  );
}
