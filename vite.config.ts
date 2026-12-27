import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Click2Have — Local Shopping",
        short_name: "Click2Have",
        description: "Shop local in Nepalgunj with Click2Have.",
        theme_color: "#f45b35",
        background_color: "#fffaf7",
        display: "standalone",
        orientation: "portrait-primary",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/pwa-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
          { src: "/pwa-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
        ]
      },
      workbox: {
        navigateFallbackDenylist: [/^\\/\.well-known\\//],
        cleanupOutdatedCaches: true
      }
    })
  ]
});
