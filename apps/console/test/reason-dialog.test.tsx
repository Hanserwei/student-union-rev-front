import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ReasonDialog } from "../src/lib/reason-dialog";

afterEach(cleanup);

it.each(["下架", "驳回", "撤销核验"])("%s 时只有空白字符的理由不能提交", async (title) => {
  const onConfirm = vi.fn(async () => {});
  render(<ReasonDialog title={title} onConfirm={onConfirm} />);
  fireEvent.click(screen.getByRole("button", { name: title }));
  const reason = await screen.findByRole("textbox", { name: "操作理由" });
  fireEvent.change(reason, { target: { value: "   " } });
  const button = screen.getByRole("button", { name: `确认${title}` });
  expect(button).toHaveProperty("disabled", true);
  fireEvent.click(button);
  expect(onConfirm).not.toHaveBeenCalled();
});

it("理由输入期间版本更新时仍提交打开对话框时的操作", async () => {
  const original = vi.fn(async () => {}),
    latest = vi.fn(async () => {});
  const view = render(<ReasonDialog title="下架" onConfirm={original} />);
  fireEvent.click(screen.getByRole("button", { name: "下架" }));
  const reason = await screen.findByRole("textbox", { name: "操作理由" });
  view.rerender(<ReasonDialog title="下架" onConfirm={latest} />);
  fireEvent.change(reason, { target: { value: "  资料需重新核验  " } });
  fireEvent.click(screen.getByRole("button", { name: "确认下架" }));
  await waitFor(() => expect(original).toHaveBeenCalledWith("资料需重新核验"));
  expect(latest).not.toHaveBeenCalled();
});

it("填写理由时任务已进入处理状态，应撤回已打开对话框的确认权限", async () => {
  const onConfirm = vi.fn(async () => {});
  const view = render(<ReasonDialog title="重投事件" onConfirm={onConfirm} />);
  fireEvent.click(screen.getByRole("button", { name: "重投事件" }));
  fireEvent.change(await screen.findByRole("textbox", { name: "操作理由" }), {
    target: { value: "核对监听器状态后重投" },
  });
  view.rerender(<ReasonDialog title="重投事件" onConfirm={onConfirm} disabled />);
  const confirm = screen.getByRole("button", { name: "确认重投事件" });
  expect(confirm).toHaveProperty("disabled", true);
  fireEvent.click(confirm);
  expect(onConfirm).not.toHaveBeenCalled();
});
