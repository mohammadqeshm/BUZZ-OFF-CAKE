import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import App from "./App";
import { ErrorBoundary, FatalScreen } from "./components/ErrorScreens";
import { platformBridge } from "./game/platform";
import { isWebGLAvailable } from "./utils/webgl";

const root = createRoot(document.getElementById("root")!);

async function boot() {
  if (!isWebGLAvailable()) {
    // No 3D support at all: skip booting the engine and explain it nicely.
    root.render(<FatalScreen kind="no-webgl" />);
    return;
  }
  // Platform builds (Playgama) must initialise their SDK and load the cloud save BEFORE the game starts.
  // On the plain web build this resolves immediately. It never throws.
  await platformBridge.init();
  document.documentElement.lang = platformBridge.language;
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}

void boot();
