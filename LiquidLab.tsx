import { useState } from "react";
import { artistLine, tracks } from "../../lib/chart";
import { cn } from "../../utils/cn";
import { RippleSim } from "../gl/RippleSim";
import { usePeek } from "../TrackPeek";
import { Cover, Equalizer, Icon, Reveal, SectionHeading } from "../ui";

export function LiquidLab() {
  const peek = usePeek();
  const [pick, setPick] = useState(0);
  const track = tracks[pick];

  return (
    <section id="liquid" className="relative py-24 md:py-32">
      <SectionHeading kicker="Liquid simulation" title="Stir the Chart">
        Drag through the pool to make waves. Pick a song below to pour in its colours and its sigil.
      </SectionHeading>

      <Reveal className="mx-auto mt-12 max-w-6xl px-3">
        <div className="cut relative h-[68svh] min-h-[420px] overflow-hidden bg-black">
          <RippleSim palette={track.palette} seed={track.id} caption={track.title} />
          <div className="glass pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-full py-1.5 pl-4 pr-1.5 text-white">
            <Equalizer />
            <p className="min-w-0 truncate text-xs">
              <b>#{track.rank}</b> {track.title} · {artistLine(track)}
            </p>
            <button
              onClick={(e) => peek.pin(pick, e.currentTarget, e.detail === 0)}
              aria-haspopup="dialog"
              className="group pointer-events-auto flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black"
            >
              Details <Icon name="plus" className="size-3" />
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10" role="group" aria-label="Choose a song for the pool">
          {tracks.slice(0, 10).map((t, i) => (
            <button
              key={t.id}
              onClick={() => {
                peek.close();
                setPick(i);
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && peek.hover(i, e.currentTarget)}
              onPointerLeave={(e) => e.pointerType === "mouse" && peek.leave()}
              data-cursor="POUR"
              aria-pressed={pick === i}
              aria-label={`Pour #${t.rank} ${t.title}`}
              className={cn(
                "group aspect-square overflow-hidden rounded-full border-2 p-0.5 transition-all duration-500 ease-[cubic-bezier(.3,1.7,.5,1)]",
                pick === i ? "scale-110 border-accent" : "border-line hover:scale-105",
              )}
            >
              <Cover track={t} className="size-full rounded-full" />
            </button>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
