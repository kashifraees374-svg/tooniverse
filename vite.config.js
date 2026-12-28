import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig(({ mode }) => {
  const isPages = mode === "pages";
  return {
    base: isPages ? "./" : "/",
    define: { "import.meta.env.VITE_STATIC_MODE": JSON.stringify(isPages) },
    plugins: [react(), tailwindcss()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
      proxy: { "/api": "http://127.0.0.1:8000" },
    },
    build: {
      outDir: isPages ? "dist-pages" : "dist",
      chunkSizeWarningLimit: 1800,
    },
  };
});
