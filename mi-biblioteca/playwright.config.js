import { defineConfig, devices } from "@playwright/test";

// Recorridos end-to-end contra la app levantada con Docker Compose + OpenAI falso.
// ¡Crean datos! Usar un stack aparte, nunca la biblioteca real (ver README).
//   E2E_BASE_URL=http://localhost:8086 npm run test:e2e
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:8086",
    locale: "es-AR",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 } } },
  ],
});
