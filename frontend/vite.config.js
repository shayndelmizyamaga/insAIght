import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
      "/material": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
      "/note": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
      // Forward quiz and question endpoints to Spring Boot (K6)
      "/quiz": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
      "/question": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
});

// import { defineConfig } from "vite";
// import react from "@vitejs/plugin-react";

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       "/api": {
//         target: "http://localhost:8080",
//         changeOrigin: true,
//       },
//       "/material": {
//         target: "http://localhost:8080",
//         changeOrigin: true,
//       },
//       "/note": {
//         target: "http://localhost:8080",
//         changeOrigin: true,
//       },
//     },
//   },
// });

