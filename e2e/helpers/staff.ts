import { expect, type Page } from "@playwright/test";
import { expectToast } from "./productAdmin";

interface StaffSeed {
  userId: string;
  name: string;
  phone: string;
  password: string;
}

// 직원 계정 화면에 그 아이디가 없으면 [+ 직원 추가]로 만든다. 직원은 지우지 않으므로 한 번 만들면 계속 쓴다
export async function ensureStaff(page: Page, staff: StaffSeed) {
  await page.goto("/admin/staff");
  await expect(page.getByRole("heading", { name: "직원 계정" })).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: staff.userId });
  await expect(page.getByRole("row").nth(1)).toBeVisible();
  if ((await row.count()) > 0) return;

  await page.getByRole("button", { name: "+ 직원 추가" }).click();
  const add = page.getByRole("dialog", { name: "직원 추가" });
  await add.getByRole("textbox", { name: "아이디", exact: true }).fill(staff.userId);
  await add.getByRole("textbox", { name: "이름", exact: true }).fill(staff.name);
  await add.getByRole("textbox", { name: "연락처", exact: true }).fill(staff.phone);
  await add.getByLabel("비밀번호", { exact: true }).fill(staff.password);
  await add.getByLabel("비밀번호 확인").fill(staff.password);
  await add.getByRole("button", { name: "추가" }).click();
  await expectToast(page, "직원 계정을 만들었습니다.");
  await expect(row).toContainText(staff.name);
}
