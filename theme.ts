import { useSyncExternalStore } from "react";

export type Theme = "void" | "bone";

const KEY = "sigil100:theme";
const listeners = new Set<() => void>();

export const getTheme = (): Theme => (document.documentElement.dataset.theme === "bone" ? "bone" : "void");

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage can be blocked (private mode, sandboxed frames) */
  }
  listeners.forEach((l) => l());
}

export function useTheme() {
  return useSyncExternalStore((onChange) => {
    listeners.add(onChange);
    return () => listeners.delete(onChange);
  }, getTheme);
}

/** Switch theme with a circular liquid reveal from (x, y) where supported. */
export function switchTheme(next: Theme, x: number, y: number) {
  if (next === getTheme()) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = document as any;
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setTheme(next);
    return;
  }
  const transition = doc.startViewTransition(() => setTheme(next));
  transition.ready
    .then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 750, easing: "cubic-bezier(.7,0,.2,1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
}
