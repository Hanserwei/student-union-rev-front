import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Tabs, TabsList, TabsPanel, TabsTab } from "../index";
import "../styles/globals.css";

afterEach(cleanup);
it("方向键移动后按回车激活标签并显示对应的具名面板", async () => {
  render(
    <Tabs defaultValue="source">
      <TabsList aria-label="编辑视图">
        <TabsTab value="source">源码</TabsTab>
        <TabsTab value="preview">预览</TabsTab>
      </TabsList>
      <TabsPanel value="source">编辑内容</TabsPanel>
      <TabsPanel value="preview">预览内容</TabsPanel>
    </Tabs>,
  );

  await userEvent.tab();
  await userEvent.keyboard("{ArrowRight}{Enter}");

  await expect
    .element(page.getByRole("tab", { name: "预览" }))
    .toHaveAttribute("aria-selected", "true");
  await expect.element(page.getByRole("tabpanel", { name: "预览" })).toHaveTextContent("预览内容");
});
