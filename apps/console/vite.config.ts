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
            {
              name: "navigation",
              test: /\/node_modules\/(?:@tanstack\/(?:react-router|router-core|react-query|query-core|react-form|form-core|store)|openapi-fetch|openapi-react-query|zustand|zod)\//,
            },
            // 拆分 Ant Design 生态三方依赖，避免图标、底层 rc 组件与重型数据组件混入业务首屏 chunk。
            { name: "antd-icons", test: /\/node_modules\/@ant-design\/(?:icons|icons-svg)\// },
            { name: "rc-vendor", test: /\/node_modules\/(?:@rc-component|rc-[^/]+)\// },
            {
              name: "antd-data",
              test: /\/node_modules\/antd\/es\/(?:table|date-picker|calendar|form|select|pagination|tree|upload|descriptions|statistic)\//,
            },
            {
              name: "antd-vendor",
              test: /\/node_modules\/(?:antd|@ant-design\/(?:cssinjs|cssinjs-utils|colors|fast-color)|dayjs)\//,
            },
            {
              name: "codemirror-vendor",
              test: /\/node_modules\/(?:@codemirror|@lezer)\//,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    proxy: { "/api": { target: "http://localhost:8080", changeOrigin: false } },
  },
});
