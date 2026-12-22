import { chart, links } from "../lib/chart";
import { scrollToId } from "../lib/scroll";
import { ThemeSwitch } from "./Navbar";
import { Icon } from "./ui";

export function Footer() {
  return (
    <footer className="relative overflow-clip border-t border-line pb-10 pt-14">
      <div className="flex w-max [animation:marquee_28s_linear_infinite]" aria-hidden="true">
        {[0, 1].map((i) => (
          <span key={i} className="chrome-text whitespace-nowrap font-display text-[15vw] leading-none">
            SIGIL/100 ✦ SIGIL/100 ✦&nbsp;
          </span>
        ))}
      </div>
      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center gap-6 px-5 text-center md:flex-row md:justify-between md:text-left">
        <p className="max-w-md text-xs leading-relaxed text-dim">
          Track data and cover art from the Spotify playlist{" "}
          <a href={links.playlist()} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-4">
            {chart.name}
          </a>
          . A fan showcase, not affiliated with Spotify, Billboard or the artists. Artwork and music belong to their owners.
        </p>
        <ThemeSwitch />
        <button onClick={() => scrollToId("home")} className="group flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
          Back to top
          <span className="grid size-9 place-items-center rounded-full border border-line">
            <Icon name="down" className="size-4 rotate-180" />
          </span>
        </button>
      </div>
    </footer>
  );
}
