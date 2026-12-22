import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import App from "./App";
import { ErrorBoundary, FatalScreen } from "./components/ErrorScreens";
import { isWebGLAvailable } from "./utils/webgl";

const root = createRoot(document.getElementById("root")!);

if (!isWebGLAvailable()) {
  // No 3D support at all: skip booting the engine and explain it nicely.
  root.render(<FatalScreen kind="no-webgl" />);
} else {
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}
