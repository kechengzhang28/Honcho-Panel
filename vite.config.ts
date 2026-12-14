import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const allowedHosts = env.VITE_ALLOWED_HOSTS
    ? env.VITE_ALLOWED_HOSTS.split(",").map((h) => h.trim())
    : ["localhost", ".local"];

  return {
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
    },
    plugins: [react(), tailwindcss(), tsconfigPaths()],
    resolve: {
      // The CommonJS SDK otherwise pulls all Zod locales into the browser bundle.
      alias: [{ find: /^zod$/, replacement: fileURLToPath(import.meta.resolve("zod")) }],
    },
    build: {
      rollupOptions: {
        output: {
          // Keep the two largest dependencies cacheable across panel-only updates.
          manualChunks: {
            honcho: ["@honcho-ai/sdk"],
            react: ["react", "react-dom/client", "react-router"],
          },
        },
      },
    },
    server: {
      host: true,
      allowedHosts,
    },
    define: {
      // @honcho-ai/sdk references process.env in the browser, needs polyfill
      "process.env": JSON.stringify({}),
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version || "0.0.0"),
    },
  };
});
