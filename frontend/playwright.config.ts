import { defineConfig } from "@playwright/test";
export default defineConfig({
  use: { channel: "chrome", baseURL: "http://127.0.0.1:4173" },
  workers: 1,
  webServer: [
    {
      command:
        "cd .. && BR_ACCOUNT_DIR=$(mktemp -d) .venv/bin/python -m uvicorn backend.local.mock_api:app --port 8071",
      port: 8071,
    },
    {
      command:
        "VITE_API_BASE_URL=http://127.0.0.1:8071/v1 npm run build -- --outDir dist-test && npx vite preview --outDir dist-test --host 127.0.0.1 --port 4173 --strictPort",
      port: 4173,
    },
  ],
});
