/**
 * One shared "song card" popover for the whole site.
 * Mouse: hover to peek, click to pin. Touch: tap (bottom sheet). Keyboard: focus / Enter, Esc closes.
 */
import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { artistLine, dateLabel, duration, links, tracks, type Track } from "../lib/chart";
import { useMediaQuery } from "../lib/hooks";
import { getLyricsPreview, type Lyrics } from "../lib/lyrics";
import { cn } from "../utils/cn";
import { Cover, Equalizer, Icon, Sigil } from "./ui";

type PeekState = { index: number; anchor: Element; rect: DOMRect; pinned: boolean; keyboard: boolean } | null;

type PeekActions = {
  hover: (index: number, el: Element) => void;
  leave: () => void;
  hold: () => void;
  pin: (index: number, el: Element, keyboard?: boolean) => void;
  close: () => void;
  isOpen: () => boolean;
};

const PeekContext = createContext<PeekActions | null>(null);

export function usePeek() {
  const value = useContext(PeekContext);
  if (!value) throw new Error("usePeek needs <PeekProvider>");
  return value;
}

/** Spread onto any element that represents a song. */
export function peekProps(peek: PeekActions, index: number) {
  const track = tracks[index];
  return {
    "data-cursor": "PEEK",
    "aria-haspopup": "dialog" as const,
    "aria-label": `Number ${track.rank}: ${track.title} by ${artistLine(track)}`,
    onPointerEnter: (e: PointerEvent<Element>) => e.pointerType === "mouse" && peek.hover(index, e.currentTarget),
    onPointerLeave: (e: PointerEvent<Element>) => e.pointerType === "mouse" && peek.leave(),
    onClick: (e: MouseEvent<Element>) => peek.pin(index, e.currentTarget, e.detail === 0),
    onFocus: (e: FocusEvent<Element>) => e.currentTarget.matches(":focus-visible") && peek.hover(index, e.currentTarget),
    onBlur: () => peek.leave(),
  };
}

export function PeekProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PeekState>(null);
  const current = useRef<PeekState>(null);
  const timer = useRef(0);
  const restoring = useRef(false);

  const actions = useMemo<PeekActions>(() => {
    const apply = (next: PeekState) => {
      current.current = next;
      setState(next);
    };
    const show = (index: number, el: Element, pinned: boolean, keyboard: boolean) =>
      apply({ index, anchor: el, rect: el.getBoundingClientRect(), pinned, keyboard });
    const hold = () => window.clearTimeout(timer.current);
    return {
      hold,
      hover(index, el) {
        hold();
        if (restoring.current || current.current?.pinned) return;
        // small intent delay so sweeping across cards doesn't flicker
        timer.current = window.setTimeout(
          () => el.isConnected && show(index, el, false, false),
          current.current ? 110 : 170,
        );
      },
      leave() {
        hold();
        if (current.current && !current.current.pinned) {
          timer.current = window.setTimeout(() => apply(null), 240);
        }
      },
      pin(index, el, keyboard = false) {
        hold();
        show(index, el, true, keyboard);
      },
      close() {
        hold();
        const was = current.current;
        apply(null);
        if (was?.keyboard && was.anchor instanceof HTMLElement) {
          // handing focus back fires onFocus, which must not reopen the card
          restoring.current = true;
          was.anchor.focus({ preventScroll: true });
          restoring.current = false;
        }
      },
      isOpen: () => current.current !== null,
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && actions.close();
    const onScroll = () => !current.current?.pinned && actions.close();
    const onDown = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element).closest("[data-peek-panel]")) actions.close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [state, actions]);

  return (
    <PeekContext.Provider value={actions}>
      {children}
      <AnimatePresence>{state && <Panel key="panel" state={state} actions={actions} />}</AnimatePresence>
    </PeekContext.Provider>
  );
}

function Panel({ state, actions }: { state: NonNullable<PeekState>; actions: PeekActions }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheet = useMediaQuery("(max-width: 767px)");
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const track = tracks[state.index];

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || sheet) return;
    const place = () => {
      const { rect } = state;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const pad = 12;
      // overlap the card by a few px so there's no gap for the pointer to fall into
      let left = rect.right - 8;
      if (left + w > window.innerWidth - pad) left = rect.left - w + 8;
      if (left < pad) left = Math.max(pad, Math.min(window.innerWidth - w - pad, rect.left + rect.width / 2 - w / 2));
      const top = Math.max(72, Math.min(window.innerHeight - h - pad, rect.top + rect.height / 2 - h / 2));
      setPos({ left, top: Math.max(pad, top) });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [state, sheet]);

  useEffect(() => {
    if (state.keyboard) closeRef.current?.focus({ preventScroll: true });
  }, [state]);

  return (
    <motion.div
      ref={ref}
      data-peek-panel
      data-lenis-prevent
      role="dialog"
      aria-label={`${track.title} details`}
      onPointerEnter={actions.hold}
      onPointerLeave={(e) => e.pointerType === "mouse" && actions.leave()}
      initial={{ opacity: 0, scale: 0.92, y: sheet ? 60 : 8, filter: "blur(8px)" }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 0.95, y: sheet ? 60 : 4, filter: "blur(6px)", transition: { duration: 0.18 } }}
      transition={{ type: "spring", duration: 0.42, bounce: 0.22 }}
      className={cn(
        "glass glass-dense cut scrollbar-thin fixed z-[65] overflow-y-auto overscroll-contain p-4 text-ink",
        sheet ? "inset-x-2 bottom-2 max-h-[78svh]" : "max-h-[calc(100svh-84px)] w-[360px]",
      )}
      style={sheet ? undefined : pos}
    >
      <Details key={track.id} track={track} onClose={actions.close} closeRef={closeRef} />
    </motion.div>
  );
}

function Details({
  track,
  onClose,
  closeRef,
}: {
  track: Track;
  onClose: () => void;
  closeRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <>
      <div className="flex gap-3">
        <Cover track={track} size="md" className="size-24 shrink-0" alt={`${track.title} cover art`} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-accent">
            #{track.rank} <Equalizer />
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-lg font-semibold leading-tight">{track.title}</h3>
          <p className="mt-1 text-sm text-dim">
            {track.artists.map((a, i) => (
              <span key={a.id}>
                {i > 0 && ", "}
                <a
                  href={links.artist(a)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-line underline-offset-4 hover:text-ink hover:decoration-accent"
                >
                  {a.name}
                </a>
              </span>
            ))}
          </p>
        </div>
        <button ref={closeRef} onClick={onClose} aria-label="Close song details" className="group self-start p-1 text-dim hover:text-ink">
          <Icon name="close" className="size-4" />
        </button>
      </div>

      <dl className="mt-3 grid grid-cols-3 border-y border-line py-2 text-center">
        {[
          ["Length", duration(track.ms)],
          ["Album date", track.released ? dateLabel(track.released) : "—"],
          ["Rating", track.explicit ? "Explicit" : "Clean"],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="font-mono text-[9px] uppercase tracking-widest text-dim">{label}</dt>
            <dd className="text-xs font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-3 flex items-center gap-2">
        <Sigil seed={track.id} className="size-9 shrink-0 text-ink" />
        <ul className="flex h-9 flex-1 overflow-hidden" aria-label="Cover colour palette">
          {track.palette.map((color, i) => (
            <li
              key={i}
              className="group/swatch flex flex-1 items-end justify-center transition-[flex-grow] duration-300 hover:grow-[2.4]"
              style={{ background: color }}
            >
              <span className="mb-0.5 rounded-sm bg-black/70 px-1 font-mono text-[9px] text-white opacity-0 group-hover/swatch:opacity-100">
                {color}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <LyricsPreview track={track} />

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={links.spotify(track)}
          target="_blank"
          rel="noopener noreferrer"
          className="group cut flex items-center justify-center gap-2 bg-ink py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent hover:text-white"
        >
          <Icon name="spotify" /> Spotify
        </a>
        <a
          href={links.youtube(track)}
          target="_blank"
          rel="noopener noreferrer"
          title="Opens a YouTube search for this song"
          className="group cut flex items-center justify-center gap-2 border border-line bg-raise/60 py-2.5 text-sm font-semibold transition-colors hover:bg-accent hover:text-white"
        >
          <Icon name="youtube" /> YouTube
        </a>
      </div>
    </>
  );
}

function LyricsPreview({ track }: { track: Track }) {
  const [lyrics, setLyrics] = useState<Lyrics | null>(null);

  useEffect(() => {
    let alive = true;
    // wait a beat so a passing hover doesn't hit the lyrics service
    const timer = window.setTimeout(() => {
      getLyricsPreview(track).then((result) => alive && setLyrics(result));
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [track]);

  return (
    <section className="mt-3 border-l-2 border-accent pl-3" aria-live="polite">
      <h4 className="font-mono text-[9px] uppercase tracking-widest text-dim">Lyrics preview</h4>
      {!lyrics && (
        <div className="mt-2 space-y-1.5" aria-label="Loading lyrics">
          {[80, 62, 72, 50].map((w) => (
            <div key={w} className="h-2.5 animate-pulse bg-line" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}
      {lyrics?.status === "ok" && (
        <p className="mt-1 text-sm italic leading-relaxed">
          {lyrics.lines.map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </p>
      )}
      {lyrics?.status === "instrumental" && <p className="mt-1 text-sm text-dim">Instrumental track.</p>}
      {lyrics?.status === "missing" && <p className="mt-1 text-sm text-dim">No preview found for this one yet.</p>}
      {lyrics?.status === "error" && <p className="mt-1 text-sm text-dim">Lyrics service is busy or unreachable. Open the card again in a moment.</p>}
      <p className="mt-1.5 flex justify-between gap-2 font-mono text-[10px] text-dim">
        {lyrics?.status === "ok" ? <span>via LRCLIB</span> : <span />}
        <a
          href={links.genius(track)}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-1 text-ink hover:text-accent"
        >
          Full lyrics on Genius <Icon name="out" className="size-3" />
        </a>
      </p>
    </section>
  );
}
