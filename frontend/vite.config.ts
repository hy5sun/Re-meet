import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "https://i14a706.p.ssafy.io",
        changeOrigin: true,
        secure: false,
        headers: {
          Origin: "https://localhost:5173",
        },
      },
      "/ws-signaling": {
        target: "http://i14a706.p.ssafy.io:8092",
        changeOrigin: true,
        secure: false,
        ws: true, // WebSocket 지원 활성화
      },
    },
  },
});
