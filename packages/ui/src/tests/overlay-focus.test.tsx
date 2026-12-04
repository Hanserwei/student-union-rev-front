import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { page } from "vitest/browser";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "../index";
import "../styles/globals.css";

afterEach(cleanup);

it("通过关闭按钮退出弹窗后焦点返回打开按钮", async () => {
  render(
    <Dialog>
      <DialogTrigger render={<Button />}>打开设置</DialogTrigger>
      <DialogContent>
        <DialogTitle>设置</DialogTitle>
        <DialogClose>关闭设置</DialogClose>
      </DialogContent>
    </Dialog>,
  );
  const trigger = page.getByRole("button", { name: "打开设置" });

  await trigger.click();
  await page.getByRole("button", { name: "关闭设置" }).click();

  await expect.element(trigger).toHaveFocus();
});

it("使用指针打开抽屉后焦点进入具名面板", async () => {
  render(
    <Drawer>
      <DrawerTrigger>查看选项</DrawerTrigger>
      <DrawerContent>
        <DrawerTitle>可选项目</DrawerTitle>
        <DrawerClose>收起选项</DrawerClose>
      </DrawerContent>
    </Drawer>,
  );

  await page.getByRole("button", { name: "查看选项" }).click();

  await expect.element(page.getByRole("dialog", { name: "可选项目" })).toHaveFocus();
});
