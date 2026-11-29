import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// En desarrollo, Vite hace de proxy de /api hacia el backend: el frontend
// siempre llama a rutas relativas (/api/...), igual que detrás de nginx en
// Docker, así que no hay CORS ni URLs del backend en el código.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": { target: env.VITE_API_PROXY || "http://localhost:8080", changeOrigin: true },
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-router-dom"],
            mui: ["@mui/material", "@emotion/react", "@emotion/styled"],
          },
        },
      },
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.js"],
      include: ["src/**/*.test.{js,jsx}"],
      css: false,
      // fetch de Node necesita URLs absolutas
      env: { VITE_API_BASE_URL: "http://test.local" },
    },
  };
});
