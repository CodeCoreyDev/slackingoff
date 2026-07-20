import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Supabase config reaches the client via VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
// (.env locally, repo secrets in CI). The anon key is safe to publish — access is
// enforced server-side by Supabase row-level security, not by hiding the key.
export default defineConfig({
  // GitHub Pages serves project sites from /<repo>/, so CI sets
  // BASE_PATH=/slackingoff/. Drop that env from the workflow if the site
  // ever moves to a custom domain served from the apex.
  base: process.env.BASE_PATH ?? "/",
  resolve: {
    // Native resolution of the "@/*" alias from tsconfig.json.
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    // The router plugin must come before the React plugin.
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
  ],
});
