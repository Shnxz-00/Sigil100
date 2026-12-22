import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline shell + cover cache. Silently skipped where unsupported (e.g. sandboxed frames).
if (import.meta.env.PROD) {
  window.addEventListener("load", () => {
    try {
      navigator.serviceWorker?.register("./sw.js").catch(() => {});
    } catch {
      /* SecurityError in sandboxed iframes */
    }
  });
}
