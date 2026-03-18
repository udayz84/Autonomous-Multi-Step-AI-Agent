import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    /*
    ARCHITECTURE NOTE:
    - Proxy avoids CORS issues during local dev by letting the frontend call `/api/*`
      while Vite forwards to the backend.
    - This is the cleanest dev setup to explain in interviews.
    */
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
