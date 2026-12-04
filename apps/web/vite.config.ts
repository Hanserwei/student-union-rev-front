import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // VITE_* 会进入浏览器产物，须在 Vite 暴露配置前拦下误填的完整 Bot Token。
  const webRoot = fileURLToPath(new URL(".", import.meta.url));
  const botId = loadEnv(mode, webRoot, "VITE_TELEGRAM_BOT_ID").VITE_TELEGRAM_BOT_ID?.trim();
  if (botId && (!/^[1-9]\d*$/.test(botId) || !Number.isSafeInteger(Number(botId)))) {
    throw new Error("VITE_TELEGRAM_BOT_ID 仅接受机器人的公开数字 ID。");
  }
  return {
    ...(mode === "e2e" && { cacheDir: "node_modules/.vite-e2e" }),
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
  };
});
