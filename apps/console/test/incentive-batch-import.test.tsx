import { act, fireEvent, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { deferred } from "./deferred";
import { day, incentiveServer } from "./incentive-fixtures";
import { renderRoute } from "./render-route";

incentiveServer();

it("导入新采样文件期间须等到新预览就绪才能提交", async () => {
  const read = deferred();
  const file = Object.assign(new File([], "采样.csv"), {
    text: () => read.promise.then(() => "285104,41"),
  });
  await renderRoute(`/admin/incentives/rankings?statDate=${day}`);
  fireEvent.click(await screen.findByRole("button", { name: "批量补录采样" }));
  const dialog = within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText(/批量采样数据/), { target: { value: "172391,23" } });
  const submit = dialog.getByRole("button", { name: /确认批量补录/ });
  expect(submit).toHaveProperty("disabled", false);

  fireEvent.change(dialog.getByLabelText("导入发言采样 CSV 文件"), { target: { files: [file] } });

  expect(submit).toHaveProperty("disabled", true);
  await act(async () => read.resolve());
  expect(dialog.getByLabelText(/批量采样数据/)).toHaveProperty("value", "285104,41");
  expect(submit).toHaveProperty("disabled", false);
});
