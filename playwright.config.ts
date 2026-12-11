import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, locale: "it-IT", trace: "retain-on-failure" },
  projects: [{ name: "mobile", use: { ...devices["Pixel 7"] } }],
  webServer: {
    // Build di produzione con login di sviluppo abilitato (vedi ALLOW_DEV_AUTH in src/lib/env.ts)
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Mai riusare un server avviato a mano: potrebbe servire una build vecchia
    reuseExistingServer: false,
    timeout: 300_000,
    env: { ADMIN_EMAILS: "admin@test.local", ALLOW_DEV_AUTH: "1", NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
  },
});
