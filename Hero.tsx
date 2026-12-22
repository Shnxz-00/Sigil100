import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { chart, dateLabel, stats } from "../../lib/chart";
import { scrollToId } from "../../lib/scroll";
import { LiquidChrome } from "../gl/LiquidChrome";
import { AnimatedNumber, Equalizer, Icon, Sigil } from "../ui";

export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const titleY = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const fade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 40 },
    animate: ready ? { opacity: 1, y: 0 } : undefined,
    transition: { delay, duration: 1, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section ref={ref} id="home" className="relative flex min-h-svh flex-col items-center justify-between overflow-hidden px-4 pb-6 pt-20">
      <Sigil
        seed="SIGIL/100"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[125vmin] -translate-x-1/2 -translate-y-1/2 text-ink/[0.045]"
      />
      <LiquidChrome className="absolute inset-0" />

      <motion.p {...rise(0.15)} className="glass relative z-10 flex items-center gap-3 rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] sm:text-[11px]">
        <Equalizer className="text-accent" />
        {chart.name} · snapshot {dateLabel(chart.fetchedAt)}
      </motion.p>

      {/* difference blend: the letters invert wherever liquid chrome passes behind */}
      <motion.div style={{ y: titleY, opacity: fade }} className="pointer-events-none relative z-10 text-white mix-blend-difference">
        <motion.h1 {...rise(0.25)} className="text-center font-display text-[27vw] leading-[0.82] sm:text-[23vw] xl:text-[18rem]">
          SIGIL<span className="opacity-50">/</span>100
        </motion.h1>
      </motion.div>

      <div className="relative z-10 flex w-full flex-col items-center gap-5">
        <motion.div {...rise(0.4)} className="flex flex-col items-center gap-4 text-center">
          <p className="max-w-md text-balance text-sm font-medium [text-shadow:0_1px_12px_var(--bg)] md:text-base">
            The {stats.tracks} songs on the chart right now, forged in liquid chrome. Hover any of them to meet the artist.
          </p>
          <div className="flex gap-3">
            <button onClick={() => scrollToId("palettes")} data-cursor="ENTER" className="group cut flex items-center gap-2 bg-ink px-5 py-3 text-sm font-semibold text-bg hover:bg-accent hover:text-white">
              Open the palettes <Icon name="down" className="size-4" />
            </button>
            <button onClick={() => scrollToId("descent")} data-cursor="FALL" className="group glass cut flex items-center gap-2 px-5 py-3 text-sm font-semibold">
              Descend <Icon name="spiral" className="size-4" />
            </button>
          </div>
        </motion.div>

        <motion.dl {...rise(0.55)} className="grid w-full max-w-3xl grid-cols-4 border-t border-line pt-4 text-center">
          {[
            ["Tracks", stats.tracks],
            ["Artists", stats.artists],
            ["Minutes", stats.minutes],
            ["Explicit", stats.explicit],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="font-mono text-[9px] uppercase tracking-[0.25em] text-dim sm:text-[10px]">{label}</dt>
              <dd className="chrome-text font-display text-4xl leading-none sm:text-5xl">
                <AnimatedNumber value={value as number} />
              </dd>
            </div>
          ))}
        </motion.dl>
      </div>
    </section>
  );
}
