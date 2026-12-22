import { motion } from "motion/react";
import art from "../assets/art/sigil.webp";
import { Icon } from "./ui";

/** In-app 404 for unknown "#/…" routes. Static hosts also get public/404.html. */
export function NotFound() {
  return (
    <main className="grain relative grid min-h-svh place-items-center overflow-hidden p-6 text-center">
      <motion.img
        src={art}
        alt=""
        animate={{ rotate: 360 }}
        transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
        className="art-blend pointer-events-none absolute w-[min(110vw,820px)] opacity-35"
      />
      <div className="relative">
        <motion.p
          className="chrome-text font-display text-[38vw] leading-none md:text-[19rem]"
          animate={{ skewX: [0, 0, -12, 9, 0, 0], x: [0, 0, 10, -8, 0, 0] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.8, 0.83, 0.86, 0.9, 1] }}
        >
          404
        </motion.p>
        <h1 className="text-2xl font-semibold md:text-3xl">This track isn't on the chart.</h1>
        <p className="mt-2 text-sm text-dim">The link is broken, or the song has dropped off.</p>
        <a href="#" data-cursor="RETURN" className="group cut mt-7 inline-flex items-center gap-2 bg-ink px-6 py-3 text-sm font-semibold text-bg hover:bg-accent hover:text-white">
          <Icon name="left" className="size-4" /> Back to the chart
        </a>
      </div>
    </main>
  );
}
