/**
 * "Hover members": artists with more than one song. Hovering a name trails a fan of
 * covers behind the pointer; clicking expands their songs.
 */
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useState } from "react";
import { artistRanking, links, tracks } from "../../lib/chart";
import { useMediaQuery } from "../../lib/hooks";
import { cn } from "../../utils/cn";
import { peekProps, usePeek } from "../TrackPeek";
import { Cover, Icon, SectionHeading, Sigil } from "../ui";

const MEMBERS = artistRanking.filter((a) => a.songs.length > 1);

export function Artists() {
  const peek = usePeek();
  const fine = useMediaQuery("(pointer: fine)");
  const [hover, setHover] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 240, damping: 24 });
  const sy = useSpring(y, { stiffness: 240, damping: 24 });
  const rotate = useTransform(useVelocity(sx), [-1800, 1800], [-20, 20]);
  const member = MEMBERS.find((m) => m.artist.id === hover && m.artist.id !== open);

  return (
    <section id="artists" className="relative py-24 md:py-32">
      <SectionHeading kicker="Hover the members" title="The Coven">
        Artists holding more than one spot. Hover to summon their covers, click to open their songs.
      </SectionHeading>

      <ul
        className="mx-auto mt-12 grid max-w-6xl items-start gap-x-10 px-5 md:grid-cols-2"
        onPointerMove={(e) => {
          x.set(e.clientX);
          y.set(e.clientY);
        }}
        onPointerLeave={() => setHover(null)}
      >
        {MEMBERS.map(({ artist, songs }, i) => {
          const expanded = open === artist.id;
          return (
            <motion.li
              key={artist.id}
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ amount: 0.6 }}
              transition={{ type: "spring", bounce: 0.35, duration: 0.8 }}
              className="border-b border-line"
            >
              <button
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(artist.id)}
                onClick={() => setOpen(expanded ? null : artist.id)}
                aria-expanded={expanded}
                data-cursor={expanded ? "CLOSE" : "OPEN"}
                className={cn("group flex w-full items-center gap-4 py-3 text-left transition-opacity duration-300", hover && hover !== artist.id && !expanded && "opacity-30")}
              >
                <span className="font-mono text-[10px] text-dim">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 truncate font-display text-4xl leading-tight transition-all duration-500 ease-[cubic-bezier(.3,1.7,.5,1)] group-hover:translate-x-3 group-hover:text-accent md:text-5xl">
                  {artist.name}
                </span>
                <Sigil seed={artist.id} className="ml-auto size-9 shrink-0 text-accent opacity-0 transition duration-500 group-hover:rotate-180 group-hover:opacity-100" />
                <span className="font-mono text-xs text-dim">×{songs.length}</span>
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: "auto" }}
                    exit={{ height: 0 }}
                    transition={{ type: "spring", bounce: 0.4, duration: 0.6 }}
                    className="overflow-hidden"
                  >
                    <ul className="space-y-1 pb-3">
                      {songs.map((t) => (
                        <li key={t.id}>
                          <button {...peekProps(peek, tracks.indexOf(t))} className="group flex w-full items-center gap-3 p-1 text-left hover:bg-ink/5">
                            <Cover track={t} size="sm" className="size-10" />
                            <span className="w-8 font-display text-2xl">{t.rank}</span>
                            <span className="truncate text-sm">{t.title}</span>
                          </button>
                        </li>
                      ))}
                      <li>
                        <a href={links.artist(artist)} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2 p-1 text-xs font-semibold text-dim hover:text-accent">
                          <Icon name="spotify" className="size-4" /> {artist.name} on Spotify <Icon name="out" className="size-3" />
                        </a>
                      </li>
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ul>

      {fine && (
        <motion.div className="pointer-events-none fixed left-0 top-0 z-40" style={{ x: sx, y: sy, rotate }} aria-hidden="true">
          <AnimatePresence>
            {member && (
              <motion.div key={member.artist.id} className="absolute -top-24 left-8" exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.2 }}>
                {member.songs.slice(0, 3).map((t, i) => (
                  <motion.div
                    key={t.id}
                    initial={{ scale: 0, rotate: 0, x: 0 }}
                    animate={{ scale: 1, rotate: (i - 1) * 11, x: i * 46 }}
                    transition={{ type: "spring", bounce: 0.5, duration: 0.6, delay: i * 0.04 }}
                    className="absolute left-0 top-0 w-36 border border-white/25 bg-black p-1 shadow-2xl"
                  >
                    <Cover track={t} className="aspect-square w-full" />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
}
