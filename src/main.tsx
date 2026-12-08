import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import App from "./app/App";
import "./styles/index.css";
import { isAdminEnabled } from "./app/config/admin-access";
import { syncAtlasStorageFromFrontendSource } from "./app/utils/admin/dev-storage-sync";
import { installAtlasVisualViewportHeightSync } from "./app/utils/atlas-visual-viewport-height";
import { installChunkLoadRecovery } from "./app/utils/chunk-recovery";

async function bootstrap() {
  installAtlasVisualViewportHeightSync();
  installChunkLoadRecovery();

  if (isAdminEnabled()) {
    await syncAtlasStorageFromFrontendSource();
  }
  const rootElement = document.getElementById("root");
  if (!rootElement) {
    throw new Error('Root container "#root" not found');
  }
  createRoot(rootElement).render(
    <StrictMode>
      <App />
      {/* Vercel Web Analytics and Speed Insights; both load from this site's own /_vercel path. */}
      {!isAdminEnabled() && <Analytics />}
      {!isAdminEnabled() && <SpeedInsights />}
    </StrictMode>,
  );
}

void bootstrap();