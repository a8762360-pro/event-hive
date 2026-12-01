import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server.ts"],
  outDir: "dist",
  format: ["cjs","esm"],
  outExtension() {
    return {
      js: ".js",
    };
  },
  clean: true,
  sourcemap: true,
  dts: false,
  target: "node20",
  skipNodeModulesBundle: true,
});