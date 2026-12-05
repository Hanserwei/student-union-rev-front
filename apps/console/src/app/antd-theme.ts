import { theme as antdTheme, type ThemeConfig } from "antd";

/**
 * 构建 B 端控制台的 Ant Design v6 主题配置。
 *
 * 遵循 `antd design.md` 的三层中性表面与种子色派生机制：亮暗模式通过官方算法切换，
 * 避免手动反色破坏阴影、边框与交互态的非线性对比度关系。
 */
export function createConsoleTheme(mode: "light" | "dark"): ThemeConfig {
  return {
    algorithm: mode === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: "#1677ff",
      borderRadius: 6,
      fontFamily:
        "'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
      fontFamilyCode:
        "'IBM Plex Mono', 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace",
    },
    components: {
      Layout: {
        headerHeight: 56,
        headerPadding: "0 20px",
      },
    },
  };
}
