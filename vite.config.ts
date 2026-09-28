import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    server: {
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
});
