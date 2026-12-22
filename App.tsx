import { AnimatePresence, MotionConfig } from "motion/react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Crosshair } from "./components/Crosshair";
import { Footer } from "./components/Footer";
import { Loader } from "./components/Loader";
import { Navbar } from "./components/Navbar";
import { NotFound } from "./components/NotFound";
import { Artists } from "./components/sections/Artists";
import { Codex } from "./components/sections/Codex";
import { CrownPath } from "./components/sections/CrownPath";
import { Descent } from "./components/sections/Descent";
import { Hero } from "./components/sections/Hero";
import { InfiniteCanvas } from "./components/sections/InfiniteCanvas";
import { LiquidLab } from "./components/sections/LiquidLab";
import { PaletteSlider } from "./components/sections/PaletteSlider";
import { Parallax } from "./components/sections/Parallax";
import { Relics } from "./components/sections/Relics";
import { PeekProvider } from "./components/TrackPeek";
import { startSmoothScroll } from "./lib/scroll";

/** Hash routes keep this working from any path: "#/anything" that isn't home is a 404. */
function useIsLost() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener("hashchange", onChange);
      return () => window.removeEventListener("hashchange", onChange);
    },
    () => window.location.hash.startsWith("#/") && window.location.hash !== "#/",
  );
}

export default function App() {
  const lost = useIsLost();
  const [loading, setLoading] = useState(true);
  const done = useCallback(() => setLoading(false), []);

  useEffect(() => (lost ? undefined : startSmoothScroll()), [lost]);

  return (
    <MotionConfig reducedMotion="user">
      {lost ? (
        <NotFound />
      ) : (
        <PeekProvider>
          <div className="grain">
            <AnimatePresence>{loading && <Loader key="loader" onDone={done} />}</AnimatePresence>
            <Navbar />
            <main>
              <Hero ready={!loading} />
              <PaletteSlider />
              <Descent />
              <CrownPath />
              <Relics />
              <Parallax />
              <InfiniteCanvas />
              <LiquidLab />
              <Artists />
              <Codex />
            </main>
            <Footer />
          </div>
        </PeekProvider>
      )}
      <Crosshair />
    </MotionConfig>
  );
}
