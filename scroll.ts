import Lenis from "lenis";

let lenis: Lenis | null = null;
let locked = false;

export function startSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
  if (locked) lenis.stop();
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToId(id: string) {
  const target = id === "home" ? 0 : document.getElementById(id);
  if (target === null) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.6 });
  else if (target === 0) window.scrollTo({ top: 0 });
  else target.scrollIntoView();
}

export function lockScroll(value: boolean) {
  locked = value;
  document.documentElement.classList.toggle("scroll-locked", value);
  if (value) lenis?.stop();
  else lenis?.start();
}
