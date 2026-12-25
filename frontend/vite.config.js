/* The build of the pages. In development the calls to /api go on to Laravel, by default on port 8000 (API_TARGET). */
import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: process.env.API_TARGET ?? "http://127.0.0.1:8000",
        changeOrigin: true,
        headers: { Accept: "application/json" },
      },
    },
  },
});
