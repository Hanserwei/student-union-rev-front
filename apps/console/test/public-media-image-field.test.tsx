import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { PublicMediaInput } from "../src/lib/forms/public-media-input";

function CoverFieldHarness({ initial = "" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <PublicMediaInput
      label="封面地址"
      name="coverUrl"
      value={value}
      errors={[]}
      usage="CONTENT_COVER"
      mediaType="IMAGE"
      uploadLabel="上传封面"
      onBlur={() => {}}
      onChange={setValue}
    />
  );
}

it("空态点击按钮弹出选择卡片，填入图片链接确认后直接展示预览并支持更换与移除", async () => {
  const firstUrl = "https://cdn.example.org/covers/first.jpg";
  const secondUrl = "https://cdn.example.org/covers/second.jpg";

  render(<CoverFieldHarness />);

  const trigger = screen.getByRole("button", { name: "封面地址" });
  expect(trigger.textContent).toContain("选择封面");
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByText("图片链接"));

  const urlInput = await screen.findByLabelText("封面地址图片链接");
  fireEvent.change(urlInput, { target: { value: "http://insecure.example.org/bad.jpg" } });
  fireEvent.click(screen.getByRole("button", { name: "确定" }));
  expect(await screen.findByText(/请输入以 https:\/\/ 或/)).toBeDefined();

  fireEvent.change(urlInput, { target: { value: firstUrl } });
  fireEvent.click(screen.getByRole("button", { name: "确定" }));

  await waitFor(() =>
    expect(screen.getByAltText("封面地址预览").getAttribute("src")).toBe(firstUrl),
  );

  fireEvent.click(screen.getByRole("button", { name: "更换封面地址" }));
  const replaceInput = await screen.findByLabelText("封面地址图片链接");
  fireEvent.change(replaceInput, { target: { value: secondUrl } });
  fireEvent.click(screen.getByRole("button", { name: "确定" }));

  await waitFor(() =>
    expect(screen.getByAltText("封面地址预览").getAttribute("src")).toBe(secondUrl),
  );

  fireEvent.click(screen.getByRole("button", { name: "移除封面地址" }));

  await waitFor(() => expect(screen.queryByAltText("封面地址预览")).toBeNull());
  expect(screen.getByRole("button", { name: "封面地址" }).textContent).toContain("选择封面");
});
