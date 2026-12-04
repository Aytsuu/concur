import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const desktopPort = Number(process.env.CONCUR_DESKTOP_PORT ?? 1420);
if (!Number.isInteger(desktopPort) || desktopPort < 1 || desktopPort > 65535) {
  throw new Error("CONCUR_DESKTOP_PORT must be a valid TCP port.");
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  clearScreen: false,
  server: {
    host: process.env.CONCUR_DESKTOP_PORT ? "127.0.0.1" : undefined,
    port: desktopPort,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
});
