import { expect, saveCustomerState, test } from "./fixtures";

// 카카오 고객 쿠키를 저장한다. 사람이 E2E 창에서 [카카오로 시작하기]로 로그인하면 끝난다 (pnpm e2e:customer-login)
// 카카오 화면이 남기는 콘솔 오류는 이 앱의 것이 아니라 세지 않는다
test.use({ expectedConsoleErrors: [/./] });

test("카카오 고객으로 로그인해 쿠키를 저장한다", async ({ page }) => {
  test.setTimeout(10 * 60_000);
  await page.context().clearCookies();
  await page.goto("/login");

  // 로그인이 끝나 내 정보가 고객으로 나올 때까지 기다린다
  await expect
    .poll(
      async () => {
        const response = await page.context().request.get("/api/v1/auth/me", {
          headers: { "X-Requested-With": "XMLHttpRequest" },
        });
        if (!response.ok()) return null;
        return ((await response.json()) as { data: { role: string } }).data.role;
      },
      { message: "카카오 고객으로 로그인해 주세요", timeout: 10 * 60_000, intervals: [2_000] },
    )
    .toBe("CUSTOMER");

  await saveCustomerState(page);
});
