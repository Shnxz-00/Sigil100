import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { coverUrl, type Track } from "../lib/chart";
import { sigilPaths } from "../lib/sigil";
import { cn } from "../utils/cn";

export function Sigil({ seed, className }: { seed: string; className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" fill="currentColor" className={className} aria-hidden="true">
      {sigilPaths(seed).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

const ICONS = {
  palette: ["M12 3c5 0 9 3.500 9 8 0 3-2 4-4 4h-2.500c-1.500 0-2 1.200-1.200 2.400.800 1.300.200 3.600-1.800 3.600-5 0-9-4-9-9s4.500-9 9.500-9z", "M7.500 11.500h.010", "M10 7.500h.010", "M15 7.500h.010"],
  spiral: ["M12 12a1.500 1.500 0 1 1 1.500 1.500A3 3 0 0 1 9 11.500a4.500 4.500 0 0 1 9 0 6.500 6.500 0 0 1-12.500 2.500A8.500 8.500 0 0 1 12 3"],
  crown: ["M4 20h16", "M5 16.500L3 6l5.500 4.500L12 3l3.500 7.500L21 6l-2 10.500z"],
  grid: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M14 14h6v6h-6z"],
  drop: ["M12 2.500C10 8 6 11 6 15a6 6 0 0 0 12 0c0-4-4-7-6-12.500z", "M9 15.500a3 3 0 0 0 3 3"],
  people: ["M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z", "M2.500 20c.500-4 3-6 6.500-6s6 2 6.500 6", "M16 4.500a3.500 3.500 0 0 1 0 6.500", "M18 14.500c2 .800 3.200 2.500 3.500 5.500"],
  book: ["M12 6.500C10 5 7 4.500 4 5.500v13c3-1 6-.500 8 1 2-1.500 5-2 8-1v-13c-3-1-6-.500-8 1z", "M12 6.500v13"],
  sun: ["M12 2c.600 6 2 8 4.500 10-2.500 2-3.900 4-4.500 10-.600-6-2-8-4.500-10C10 10 11.400 8 12 2z", "M2 12h3", "M19 12h3"],
  moon: ["M19.500 15A8.500 8.500 0 0 1 9 4.500 8.500 8.500 0 1 0 19.500 15z", "M17 2.500c.200 2.500 1 3.300 3.500 3.500-2.500.200-3.300 1-3.500 3.500-.200-2.500-1-3.300-3.500-3.500 2.500-.200 3.300-1 3.500-3.500z"],
  spotify: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M7 9.200c3.500-1 7.500-.700 10.500 1", "M7.500 12.600c3-.800 6-.500 8.500.900", "M8 15.800c2.300-.600 4.600-.400 6.500.700"],
  youtube: ["M3 8c0-1.600 1-2.600 2.500-2.800C7.500 5 9.700 4.800 12 4.800s4.500.200 6.500.400C20 5.400 21 6.400 21 8v8c0 1.600-1 2.600-2.500 2.800-2 .200-4.200.400-6.500.400s-4.500-.200-6.500-.400C4 18.600 3 17.600 3 16z", "M10 9l5 3-5 3z"],
  left: ["M20 12H4", "M10 6l-6 6 6 6"],
  right: ["M4 12h16", "M14 6l6 6-6 6"],
  down: ["M12 4v16", "M6 14l6 6 6-6"],
  out: ["M7 17L17 7", "M8 7h9v9"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  expand: ["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"],
  plus: ["M12 4v16", "M4 12h16"],
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("icon size-5 shrink-0", className)}
      aria-hidden="true"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} pathLength={1} />
      ))}
    </svg>
  );
}

export function Equalizer({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex h-3 items-end gap-[2px]", className)} aria-hidden="true">
      {[0, 0.35, 0.15, 0.55, 0.25].map((delay, i) => (
        <span
          key={i}
          className="h-full w-[2px] origin-bottom bg-current"
          style={{ animation: `eq 0.9s ${delay}s ease-in-out infinite` }}
        />
      ))}
    </span>
  );
}

/** Fade + lift + unblur as the block scrolls into view, and back out. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 44, filter: "blur(10px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.6 });

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => ref.current && (ref.current.textContent = String(Math.round(v))),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <span className={cn("tabular-nums", className)}>
      <span ref={ref} aria-hidden="true">
        0
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

export function SectionHeading({
  kicker,
  title,
  children,
  className,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={cn("mx-auto max-w-3xl px-6 text-center", className)}>
      <p className="mb-3 flex items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.35em] text-accent">
        <Sigil seed={title} className="size-5" />
        {kicker}
        <Sigil seed={title} className="size-5" />
      </p>
      <h2 className="chrome-text font-display text-6xl leading-none md:text-8xl">{title}</h2>
      {children && <p className="mx-auto mt-4 max-w-xl text-sm text-dim md:text-base">{children}</p>}
    </Reveal>
  );
}

export function Cover({
  track,
  size = "md",
  className,
  alt = "",
}: {
  track: Track;
  size?: "sm" | "md" | "lg";
  className?: string;
  alt?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (failed === track.id) {
    return (
      <div className={cn("grid place-items-center", className)} style={{ background: track.palette[0] }}>
        <Sigil seed={track.id} className="w-3/5 text-white/80" />
      </div>
    );
  }
  return (
    <img
      src={coverUrl(track, size)}
      alt={alt}
      crossOrigin="anonymous"
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(track.id)}
      className={cn("object-cover", className)}
      style={{ backgroundColor: track.palette[0] }}
    />
  );
}
