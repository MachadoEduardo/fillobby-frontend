import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv, type ConfigEnv } from "vite";

export default (configEnv: ConfigEnv) =>
  defineConfig({
    vite: {
      server: {
        proxy: {
          "/api": {
            target:
              loadEnv(configEnv.mode, process.cwd(), "API_PROXY_TARGET").API_PROXY_TARGET ??
              "http://localhost:3000",
            changeOrigin: true,
          },
        },
        watch: {
          usePolling: process.env.VITE_DOCKER_POLLING === "true",
          interval: 500,
        },
      },
    },
    nitro: {
      preset: process.env.NITRO_PRESET ?? "vercel",
    },
    tanstackStart: {
      server: { entry: "server" },
    },
  })(configEnv);
