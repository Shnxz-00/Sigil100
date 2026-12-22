import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { scrollToId } from "../lib/scroll";
import { switchTheme, useTheme, type Theme } from "../lib/theme";
import { cn } from "../utils/cn";
import { Icon, Sigil, type IconName } from "./ui";

const TABS: { id: string; label: string; icon: IconName }[] = [
  { id: "palettes", label: "Palettes", icon: "palette" },
  { id: "descent", label: "Descent", icon: "spiral" },
  { id: "crown", label: "Top 10", icon: "crown" },
  { id: "canvas", label: "Canvas", icon: "grid" },
  { id: "liquid", label: "Liquid", icon: "drop" },
  { id: "artists", label: "Artists", icon: "people" },
  { id: "codex", label: "Codex", icon: "book" },
];

/** Short glass pill with expandable tabs: the active / hovered tab grows its label. */
export function Navbar() {
  const [active, setActive] = useState("home");
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    // whichever section crosses the middle of the screen is active
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-50% 0px -49% 0px" },
    );
    document.querySelectorAll("main section[id]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-2">
      <motion.nav
        aria-label="Sections"
        initial={{ y: -70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", bounce: 0.35, duration: 0.9 }}
        className="glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1"
        onPointerLeave={() => setHovered(null)}
      >
        <button
          onClick={() => scrollToId("home")}
          aria-label="Back to top"
          className="grid size-8 place-items-center rounded-full text-ink transition-transform hover:rotate-180 sm:size-9"
          style={{ transitionDuration: "600ms" }}
        >
          <Sigil seed="SIGIL/100" className="size-6" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-line" />
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          const open = hovered ? hovered === tab.id : isActive;
          return (
            <button
              key={tab.id}
              onClick={() => scrollToId(tab.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "group relative flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-xs font-medium transition-colors sm:h-9 sm:min-w-9 sm:px-2.5",
                isActive ? "text-bg" : "text-dim hover:text-ink",
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={{ type: "spring", bounce: 0.3, duration: 0.55 }}
                />
              )}
              <Icon name={tab.icon} className="relative size-[17px]" />
              <AnimatePresence initial={false}>
                {open && (
                  <motion.span
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: "auto", opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ type: "spring", bounce: 0.25, duration: 0.45 }}
                    className="relative hidden overflow-hidden whitespace-nowrap md:block"
                  >
                    <span className="pl-1.5">{tab.label}</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
        <span className="mx-0.5 h-4 w-px bg-line" />
        <ThemeToggle />
      </motion.nav>
    </header>
  );
}

function themeFrom(el: HTMLElement, next: Theme) {
  const r = el.getBoundingClientRect();
  switchTheme(next, r.x + r.width / 2, r.y + r.height / 2);
}

function ThemeToggle() {
  const theme = useTheme();
  const next: Theme = theme === "void" ? "bone" : "void";
  return (
    <button
      onClick={(e) => themeFrom(e.currentTarget, next)}
      aria-label={`Switch to ${next} theme`}
      className="group grid size-8 place-items-center overflow-hidden rounded-full text-ink hover:text-accent sm:size-9"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -120, scale: 0, y: 14 }}
          animate={{ rotate: 0, scale: 1, y: 0 }}
          exit={{ rotate: 120, scale: 0, y: -14 }}
          transition={{ type: "spring", bounce: 0.4, duration: 0.6 }}
        >
          <Icon name={theme === "void" ? "sun" : "moon"} />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/** Two labelled toggle buttons (used in the footer). */
export function ThemeSwitch() {
  const theme = useTheme();
  return (
    <div className="glass inline-flex rounded-full p-1" role="group" aria-label="Colour theme">
      {(["void", "bone"] as const).map((t) => (
        <button
          key={t}
          aria-pressed={theme === t}
          onClick={(e) => themeFrom(e.currentTarget, t)}
          className={cn("group relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-widest", theme === t ? "text-bg" : "text-dim")}
        >
          {theme === t && <motion.span layoutId="theme-pill" className="absolute inset-0 rounded-full bg-ink" />}
          <Icon name={t === "void" ? "moon" : "sun"} className="relative size-4" />
          <span className="relative">{t}</span>
        </button>
      ))}
    </div>
  );
}
