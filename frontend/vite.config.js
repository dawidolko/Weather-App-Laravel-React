import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

/*
 * VITE_DEMO=true builds the public demo. Its invented parts (team, reviews, statistics, partner logos) and their
 * pictures are left out of the files, not only hidden, and the logo without a recorded source gives way to a drawn icon.
 */
const isDemo = (mode) => loadEnv(mode, ".").VITE_DEMO === "true";

const demoIcon = {
  name: "demo-icon",
  transformIndexHtml: (html) =>
    html
      .replace('href="/logo.png" type="image/png"', 'href="/weather.svg" type="image/svg+xml"')
      .replace(/\n.*content="\/logo\.png".*/g, ""),
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), isDemo(mode) && demoIcon],
  resolve: {
    alias: isDemo(mode)
      ? [
          {
            find: /^.*\/(Team|Testimonials|Counter|LogoSlider)\/\1$/,
            replacement: fileURLToPath(new URL("src/components/Hidden.jsx", import.meta.url)),
          },
        ]
      : [],
  },
  css: {
    preprocessorOptions: {
      scss: {
        sassOptions: {
          api: "modern",
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        headers: { Accept: "application/json" },
      },
    },
  },
}));
