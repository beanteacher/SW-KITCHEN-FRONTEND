import { expect, type Locator, type Page } from "@playwright/test";
import type { PostcodeAddress } from "../data/estimates";

// 오늘부터 며칠 뒤 (YYYY-MM-DD)
export function daysLater(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 날짜 칸: 단추를 눌러 달력을 열고, 그 달이 나올 때까지 [다음 달]을 눌러 날을 고른다
export async function pickDate(scope: Page | Locator, label: string, iso: string) {
  await scope.getByRole("button", { name: label, exact: true }).click();
  const calendar = scope.getByRole("dialog", { name: `${label} 달력` });
  const day = calendar.locator(`[data-day="${iso}"]`);
  for (let month = 0; month < 12 && (await day.count()) === 0; month++) {
    await calendar.getByRole("button", { name: "다음 달" }).click();
  }
  await day.click();
  await expect(calendar).toBeHidden();
}

// 주소 검색은 카카오 우편번호 팝업(바깥 서비스)이라, 카카오가 돌려주는 모양 그대로 한 주소를 고른 것처럼 넣는다
export async function stubPostcode(page: Page, address: PostcodeAddress) {
  await page.evaluate((picked) => {
    window.kakao = {
      Postcode: class {
        constructor(private options: { oncomplete: (data: typeof picked) => void }) {}
        open() {
          this.options.oncomplete(picked);
        }
      },
    } as unknown as typeof window.kakao;
  }, address);
}
