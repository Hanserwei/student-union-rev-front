import { fireEvent, screen } from "@testing-library/react";

export async function chooseOption(label: string, choice: string): Promise<void> {
  const trigger = await screen.findByRole("combobox", { name: label });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const option = await screen.findByRole("option", { name: choice });
  fireEvent.pointerDown(option);
  fireEvent.click(option);
}

export async function chooseRowAction(label: string): Promise<void> {
  const trigger = await screen.findByRole("button", { name: /的更多操作$/ });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  fireEvent.click(await screen.findByRole("menuitem", { name: label }));
}
