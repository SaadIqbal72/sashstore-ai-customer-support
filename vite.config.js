import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("framer-motion")) {
              return "framer-motion";
            }

            if (id.includes("lucide-react")) {
              return "lucide-react";
            }

            if (id.includes("react-dom") || id.includes("scheduler")) {
              return "react-vendor";
            }

            if (id.includes("react")) {
              return "react-vendor";
            }
          }
        },
      },
    },
  },
});