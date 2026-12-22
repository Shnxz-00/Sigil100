/**
 * Smooth column parallax (after Olivier Larose): four columns of chrome art and
 * covers drifting at different speeds.
 */
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import headphones from "../../assets/art/headphones.webp";
import heart from "../../assets/art/heart.webp";
import sigil from "../../assets/art/sigil.webp";
import wings from "../../assets/art/wings.webp";
import { tracks } from "../../lib/chart";
import { useMediaQuery } from "../../lib/hooks";
import { cn } from "../../utils/cn";
import { peekProps, usePeek } from "../TrackPeek";
import { Cover } from "../ui";

// a number is a track index, a string is artwork
const COLUMNS: (number | string)[][] = [
  [11, heart, 17, 44, 61],
  [sigil, 22, 33, 5, 74],
  [6, headphones, 12, 36, 52],
  [25, wings, 2, 69, 15],
];
const TOPS = ["-42%", "-90%", "-40%", "-70%"];
// travel in vh across the whole pass; large enough that no column ever runs out
const SPEEDS = [200, 330, 125, 300];

export function Parallax() {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useMediaQuery("(min-width: 768px)");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const headline = useTransform(scrollYProgress, [0.15, 0.85], ["6%", "-6%"]);

  return (
    <section id="gallery" aria-label="Chrome gallery" className="relative">
      <div ref={ref} className="relative flex h-[175vh] gap-[2vw] overflow-clip px-[2vw]">
        {COLUMNS.slice(0, wide ? 4 : 3).map((items, i) => (
          <Column key={i} items={items} wide={wide} progress={scrollYProgress} top={TOPS[i]} speed={SPEEDS[i]} />
        ))}
        <motion.h2
          style={{ x: headline }}
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 whitespace-nowrap text-center font-display text-[14vw] leading-none text-white mix-blend-difference"
        >
          Thorns &amp; Chrome
        </motion.h2>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-bg to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      </div>
    </section>
  );
}

// near-square tiles so covers stay recognisable; they stretch if a column would run short
const TILE = "aspect-[4/5] shrink-0 grow overflow-hidden";

function Column({ items, wide, progress, top, speed }: { items: (number | string)[]; wide: boolean; progress: MotionValue<number>; top: string; speed: number }) {
  const peek = usePeek();
  const y = useTransform(progress, [0, 1], ["0vh", `${speed}vh`]);
  return (
    <motion.div style={{ y, top }} className="relative flex h-full min-w-0 flex-1 flex-col gap-[2vw] will-change-transform">
      {items.map((item) =>
        typeof item === "string" ? (
          <div key={item} className={cn(TILE, "bg-black")}>
            <img src={item} alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
          </div>
        ) : (
          <button key={item} {...peekProps(peek, item)} className={cn("group", TILE)}>
            <Cover track={tracks[item % tracks.length]} size={wide ? "lg" : "md"} className="size-full transition-transform duration-700 group-hover:scale-110" />
          </button>
        ),
      )}
    </motion.div>
  );
}
