import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "../index";
import "../styles/globals.css";

afterEach(cleanup);
it("通过键盘展开折叠项可读取内容，再次激活后恢复折叠", async () => {
  render(
    <Accordion>
      <AccordionItem value="info">
        <AccordionHeader>
          <AccordionTrigger>详细说明</AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel>说明正文</AccordionPanel>
      </AccordionItem>
    </Accordion>,
  );
  const trigger = page.getByRole("button", { name: "详细说明" });

  await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
  await expect.element(page.getByText("说明正文")).toBeVisible();
  await userEvent.keyboard(" ");

  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  await expect.element(trigger).toHaveFocus();
});
