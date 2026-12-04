import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true, routeTreeFileHeader: [] }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react-runtime", test: /\/node_modules\/(?:react|react-dom|scheduler)\// },
            // 路由、缓存与查询校验是各个页面的公共依赖，独立缓存可避免随页面代码一并失效。
            {
              name: "navigation",
              test: /\/node_modules\/(?:@tanstack\/(?:react-router|react-query)|openapi-fetch|openapi-react-query|zustand|zod)\//,
            },
            // 将壳层静态依赖合并缓存，路由和交互后才会用到的模块保留异步入口。
            { name: "app-shell", tags: ["$initial"] },
            { name: "garage", test: /\/routes\/index\.tsx\?tsr-split=component$/ },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": { target: "http://localhost:8080", changeOrigin: false } },
  },
});
