import type { Page } from "@playwright/test";
import { expect } from "../fixtures";

export async function openAdminGroup(page: Page, name: string) {
  const menu = page.getByRole("navigation", { name: "관리 메뉴" });
  const group = menu.getByRole("button", { name: new RegExp(`^${name}(?: 대기 \\d+건)?$`) });
  await expect(group).toBeVisible();
  const pin = page.getByRole("button", { name: "메뉴 고정" });
  if (await pin.isVisible()) await pin.press("Enter");
  await expect(page.getByRole("button", { name: "메뉴 접기" })).toBeVisible();
  if ((await group.getAttribute("aria-expanded")) === "false") await group.click();
  await expect(group).toHaveAttribute("aria-expanded", "true");
}
