/// <reference types="vitest/config" />
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

/**
 * The web client only knows the guild node's HTTP API:
 * - VITE_API_URL set   → calls that origin directly (backend deployed elsewhere, needs KQ_CORS_ORIGINS there)
 * - VITE_API_URL unset → calls same-origin /api; in dev, Vite proxies it to KQ_API_PROXY (default http://localhost:3000)
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: {
      port: 5173,
      proxy: { "/api": { target: env.KQ_API_PROXY ?? "http://localhost:3000", changeOrigin: true } },
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-router"],
            radix: ["@radix-ui/themes", "@radix-ui/react-icons"],
            data: ["@tanstack/react-query", "zustand", "zod"],
          },
        },
      },
    },
    test: { globals: true, environment: "node", include: ["src/**/*.test.ts"] },
  };
});
