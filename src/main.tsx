import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import App from "./App";
import { HonchoProvider } from "./lib/HonchoProvider";
import "./index.css";
import "./i18n";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element not found");
createRoot(rootEl).render(
  <StrictMode>
    <HonchoProvider>
      <App />
      <Toaster position="bottom-right" />
    </HonchoProvider>
  </StrictMode>,
);
