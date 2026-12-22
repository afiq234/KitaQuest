import { defineConfig } from "tsup";

// Bundles the server (composition root + use cases + infrastructure) into one file.
export default defineConfig({
  entry: { server: "src/server.ts" },
  outDir: "dist/server",
  format: ["esm"],
  platform: "node",
  target: "node22",
  tsconfig: "tsconfig.server.json",
  sourcemap: true,
  clean: true,
  splitting: false,
  // keep "node:" specifiers — node:sqlite has no unprefixed alias
  removeNodeProtocol: false,
  // keep node_modules external; they are installed in production
  skipNodeModulesBundle: true,
});
