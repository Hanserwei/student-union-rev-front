import { StyleProvider } from "@ant-design/cssinjs";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet } from "@tanstack/react-router";
import { App, ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { type ReactElement, useEffect } from "react";
import { useAppearance } from "../lib/appearance";
import { watchConsoleSession } from "../lib/session";
import { createConsoleTheme } from "./antd-theme";

// Ant Design 日期类组件默认读取 dayjs 全局语言环境，在此与 zhCN 保持同步。
dayjs.locale("zh-cn");

// 关闭两字中文按钮自动插入空格，保证“登录/筛选/取消”等按钮的可访问名称与测试断言精确一致。
const BUTTON_CONFIG = { autoInsertSpace: false } as const;
const CONSOLE_THEMES = {
  light: createConsoleTheme("light"),
  dark: createConsoleTheme("dark"),
} as const;

export function ConsoleRoot(): ReactElement {
  const client = useQueryClient();
  const theme = useAppearance((state) => state.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // 多标签页共享会话 Cookie。重新挂载应用同时销毁路由上下文、未完成的表单与私有 Blob。
  useEffect(() => watchConsoleSession(client, () => location.replace("/login")), [client]);
  return (
    <StyleProvider layer>
      <ConfigProvider locale={zhCN} button={BUTTON_CONFIG} theme={CONSOLE_THEMES[theme]}>
        <App>
          <Outlet />
        </App>
      </ConfigProvider>
    </StyleProvider>
  );
}
