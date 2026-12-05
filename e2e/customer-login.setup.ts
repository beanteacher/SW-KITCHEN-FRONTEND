import { expect, saveCustomerState, test } from "./fixtures";

// 카카오 고객 쿠키를 저장한다 (pnpm e2e:customer-login). [카카오로 시작하기]를 대신 누르고,
// E2E 창에 카카오 로그인이 남아 있으면 바로 넘어오고, 없으면 사람이 그 창에서 카카오 아이디로 로그인하면 된다
// 카카오 화면이 남기는 콘솔 오류는 이 앱의 것이 아니라 세지 않는다
test.use({ expectedConsoleErrors: [/./] });

test("카카오 고객으로 로그인해 쿠키를 저장한다", async ({ page }) => {
  test.setTimeout(10 * 60_000);
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("link", { name: /카카오/ }).click();

  // 로그인이 끝나 이 앱의 리프레시 쿠키가 생길 때까지 기다린다 (요청을 따로 보내지 않고 창의 쿠키만 본다)
  // 리프레시 쿠키는 /api/v1/auth 경로에만 붙어서 주소로 거르지 않고 이름·도메인으로 찾는다
  await expect
    .poll(
      async () =>
        (await page.context().cookies()).some(
          (cookie) => cookie.domain === "localhost" && cookie.name === "refresh_token",
        ),
      { message: "카카오 고객으로 로그인해 주세요", timeout: 10 * 60_000, intervals: [1_000] },
    )
    .toBe(true);

  await saveCustomerState(page);
});
