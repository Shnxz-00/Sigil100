/** Bouncy accordion: the honest small print. */
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { chart, dateLabel, links } from "../../lib/chart";
import { cn } from "../../utils/cn";
import { Icon, Reveal, SectionHeading, Sigil } from "../ui";

const ITEMS: { q: string; a: ReactNode }[] = [
  {
    q: "Where does this chart come from?",
    a: (
      <>
        A snapshot of the public Spotify playlist{" "}
        <a href={links.playlist()} target="_blank" rel="noopener noreferrer" className="underline decoration-accent underline-offset-4">
          “{chart.name}” by {chart.owner}
        </a>
        , taken {dateLabel(chart.fetchedAt)}. It does not update by itself: the owner re-runs one script and rebuilds.
      </>
    ),
  },
  {
    q: "Where do the lyrics come from?",
    a: "A four-line preview is requested from LRCLIB, a community database, only when you open a song. It is kept in memory for this visit and never stored. Lyrics belong to their writers and publishers; the Genius link has the full text.",
  },
  {
    q: "What does this site know about me?",
    a: "The site itself collects nothing: no login, cookies, analytics or API keys. Loading covers and lyric previews does mean Spotify's image server and LRCLIB see your IP address and this site's domain, as with any remote file.",
  },
  {
    q: "What is cached?",
    a: "Where the host supports it, a service worker keeps the page (fresh copy first, saved copy when offline) and up to 300 cover images. Your theme choice is the only thing written to local storage.",
  },
  {
    q: "How do I drive this thing?",
    a: "Hover a song to peek, click or tap to pin it, Esc to close. Drag the palette slider and the wall; arrow keys work on both. Keyboard users can Tab to any song and press Enter.",
  },
];

export function Codex() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="codex" className="relative py-24 md:py-32">
      <SectionHeading kicker="Fine print" title="The Codex" />
      <div className="mx-auto mt-10 max-w-3xl space-y-3 px-4">
        {ITEMS.map((item, i) => {
          const active = open === i;
          return (
            <Reveal key={item.q} delay={i * 0.05}>
              <motion.div layout="position" className={cn("glass cut", active && "outline outline-1 outline-accent")}>
                <h3>
                  <button
                    onClick={() => setOpen(active ? null : i)}
                    aria-expanded={active}
                    aria-controls={`codex-${i}`}
                    className="group flex w-full items-center gap-4 px-5 py-4 text-left"
                  >
                    <motion.span animate={{ rotate: active ? 180 : 0, scale: active ? 1.25 : 1 }} transition={{ type: "spring", bounce: 0.55, duration: 0.8 }}>
                      <Sigil seed={item.q} className={cn("size-8", active ? "text-accent" : "text-ink")} />
                    </motion.span>
                    <span className="flex-1 font-semibold">{item.q}</span>
                    <motion.span animate={{ rotate: active ? 135 : 0 }} transition={{ type: "spring", bounce: 0.6 }}>
                      <Icon name="plus" />
                    </motion.span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {active && (
                    <motion.div
                      id={`codex-${i}`}
                      initial={{ height: 0 }}
                      animate={{ height: "auto" }}
                      exit={{ height: 0 }}
                      transition={{ type: "spring", bounce: 0.45, duration: 0.7 }}
                      className="overflow-hidden"
                    >
                      <motion.p
                        initial={{ y: -18, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ type: "spring", bounce: 0.5, duration: 0.8, delay: 0.08 }}
                        className="px-5 pb-5 text-sm leading-relaxed text-dim"
                      >
                        {item.a}
                      </motion.p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
