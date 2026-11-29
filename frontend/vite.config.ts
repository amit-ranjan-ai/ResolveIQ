import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },

  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-vendor",
              test: /node_modules\/(react|react-dom|scheduler)\//,
              priority: 30,
            },
            {
              name: "charts",
              test: /node_modules\/(recharts|d3-[^/]+)\//,
              priority: 20,
            },
            {
              name: "motion",
              test: /node_modules\/motion\//,
              priority: 20,
            },
            {
              name: "ui-vendor",
              test: /node_modules\/(@base-ui|@radix-ui|lucide-react)\//,
              priority: 10,
            },
            {
              name: "data-vendor",
              test: /node_modules\/(axios|@tanstack|date-fns|zod|react-hook-form)\//,
              priority: 10,
            },
          ],
        },
      },
    },
  },
});
