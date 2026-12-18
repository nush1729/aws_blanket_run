import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwind(),
    {
      name: "hosted-router-base",
      enforce: "pre",
      transform(code, id) {
        // Router uses a placeholder origin for resolving relative URLs outside a browser.
        if (
          mode === "aws" &&
          id.includes("/react-router/") &&
          code.includes("http://localhost")
        )
          return code.replaceAll("http://localhost", "https://router.invalid");
      },
    },
  ],
  server: { host: "127.0.0.1", strictPort: true },
}));
