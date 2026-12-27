import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    build: {
      outDir: fileURLToPath(new URL("../server/public", import.meta.url)),
      emptyOutDir: true,
    },
    server: {
      proxy: {
        "/api": {
          target: env.VITE_BACKEND_ORIGIN || "http://localhost:8000",
          changeOrigin: true,
        },
      },
    },
  };
});
