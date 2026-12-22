import { useState } from "react";
import { artistLine, dateLabel, duration, links, relics, tracks } from "../../lib/chart";
import { cn } from "../../utils/cn";
import { usePeek } from "../TrackPeek";
import { Cover, Icon, Reveal, SectionHeading } from "../ui";

/** Expand-on-hover panels for the oldest records still on the chart. */
export function Relics() {
  const peek = usePeek();
  const [open, setOpen] = useState(0);

  return (
    <section id="relics" className="relative py-24 md:py-32">
      <SectionHeading kicker="Expand on hover" title="Relics">
        The oldest records still clinging to the chart. Years are the album dates Spotify lists.
      </SectionHeading>

      <Reveal className="mx-auto mt-12 max-w-6xl px-3">
        <div className="flex h-[680px] flex-col gap-2 md:h-[540px] md:flex-row">
          {relics.map((t, i) => {
            const active = open === i;
            return (
              <article
                key={t.id}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
                className="cut relative min-h-0 min-w-0 basis-0 overflow-hidden text-white transition-[flex-grow] duration-700 ease-[cubic-bezier(.34,1.45,.55,1)]"
                style={{ flexGrow: active ? 5 : 1, background: t.palette[0] }}
              >
                <Cover
                  track={t}
                  size="lg"
                  className={cn("absolute inset-0 size-full transition duration-700", active ? "scale-100" : "scale-125 grayscale")}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/10" />
                <button
                  onClick={() => setOpen(i)}
                  onFocus={() => setOpen(i)}
                  data-cursor={active ? "OPEN" : "EXPAND"}
                  aria-expanded={active}
                  aria-label={`${t.title} by ${artistLine(t)}`}
                  className="absolute inset-0"
                />
                <p
                  className={cn(
                    "pointer-events-none absolute font-display leading-none transition-all duration-500",
                    active ? "left-4 top-3 text-7xl md:text-8xl" : "left-3 top-1/2 -translate-y-1/2 text-4xl md:left-1/2 md:-translate-x-1/2 md:-rotate-90 md:text-6xl",
                  )}
                >
                  {t.released!.slice(0, 4)}
                </p>
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 bottom-0 p-4 transition-all duration-500",
                    active ? "opacity-100 delay-200" : "invisible translate-y-4 opacity-0",
                  )}
                >
                  <h3 className="line-clamp-2 text-xl font-semibold md:text-2xl">{t.title}</h3>
                  <p className="line-clamp-1 text-sm text-white/75">{artistLine(t)}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-white/60">
                    #{t.rank} · {duration(t.ms)} · {dateLabel(t.released!)}
                  </p>
                  <div className="pointer-events-auto mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                    <a href={links.spotify(t)} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-black hover:bg-accent hover:text-white">
                      <Icon name="spotify" className="size-4" /> Spotify
                    </a>
                    <a href={links.youtube(t)} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-1.5 rounded-full border border-white/40 bg-black/40 px-3 py-2 hover:bg-accent">
                      <Icon name="youtube" className="size-4" /> YouTube
                    </a>
                    <button
                      onClick={(e) => peek.pin(tracks.indexOf(t), e.currentTarget, e.detail === 0)}
                      aria-haspopup="dialog"
                      className="group flex items-center gap-1.5 rounded-full border border-white/40 bg-black/40 px-3 py-2 hover:bg-accent"
                    >
                      <Icon name="plus" className="size-4" /> Lyrics &amp; artist
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
