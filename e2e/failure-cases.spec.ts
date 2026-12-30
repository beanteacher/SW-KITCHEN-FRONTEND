import { expect, login, test } from "./fixtures";
import { openAdminGroup } from "./helpers/adminMenu";

// 흐름 시나리오에 넣기 어려운 실패·오류 화면 확인. 서버 응답을 일부러 바꿔 끼우거나 없는 주소로 들어간다

test.describe("오류 화면", () => {
  // 오류 화면. 없는 주소는 응답 자체가 404 라 브라우저가 콘솔에 남긴다
  test.use({ expectedConsoleErrors: [/status of 404/] });

  test("없는 주소는 쇼핑몰 틀 안에서 404 안내와 [신제품 보러 가기]를 보여 준다", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page");

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다." })).toBeVisible();
    await expect(page.getByText("입력한 주소를 다시 확인해 주세요.")).toBeVisible();
    // 머리글이 있어 메뉴·검색으로 바로 다른 곳에 갈 수 있다
    await expect(page.getByRole("banner").getByRole("searchbox", { name: "검색어" })).toBeVisible();

    await page.getByRole("link", { name: "신제품 보러 가기" }).click();
    await expect(page).toHaveURL(/\/product\/new$/);
  });

  test.describe("이전 화면", () => {
    // 머리글이 내 정보를 묻는 도중에 뒤로 가면 Safari 가 끊긴 요청을 콘솔에 남긴다
    test.use({ expectedConsoleErrors: [/status of 404|due to access control checks/] });

    test("[이전 화면으로]는 들어오기 전 화면으로 돌아간다", async ({ page }) => {
      await page.goto("/product/stock");
      await page.goto("/no-such-page");

      await page.getByRole("button", { name: "이전 화면으로" }).click();

      await expect(page).toHaveURL(/\/product\/stock$/);
    });
  });

  test.describe("관리 화면", () => {
    test("직원이 없는 관리 주소로 들어오면 관리 틀 안에서 404 를 보이고, 버튼은 [이전 화면] 하나다", async ({
      page,
    }) => {
      await login(page);
      await page.goto("/admin/no-such-menu");

      await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다." })).toBeVisible();
      await expect(page.getByText("왼쪽 메뉴에서 이동해 주세요.")).toBeVisible();
      // 관리 틀(왼쪽 메뉴)은 그대로다
      await openAdminGroup(page, "제품");
      await expect(page.getByRole("link", { name: "제품 관리" })).toBeVisible();
      await expect(page.getByRole("main").getByRole("button")).toHaveText(["이전 화면"]);
      await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);

      await page.getByRole("button", { name: "이전 화면" }).click();
      await expect(page).toHaveURL(/\/admin\/product$/);
    });
  });

  test.describe("500 화면 (개발 중에만 열리는 오류 주소)", () => {
    // 일부러 던진 오류를 브라우저·Next 가 콘솔에 남긴다
    test.use({
      expectedConsoleErrors: [/status of 500|일부러 낸 오류/],
    });

    test("쇼핑몰 안에서 나면 머리글은 두고 본문에 [다시 시도] [쇼핑몰 첫 화면]을 보인다", async ({
      page,
    }) => {
      await page.goto("/dev-error");

      await expect(page.getByRole("heading", { name: "잠시 문제가 생겼습니다." })).toBeVisible();
      await expect(
        page.getByRole("banner").getByRole("searchbox", { name: "검색어" }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();

      await page.getByRole("link", { name: "쇼핑몰 첫 화면" }).click();
      await expect(page).toHaveURL(/\/product\/new$/);
    });

    test("쇼핑몰 밖에서 나도 같은 안내를 보인다", async ({ page }) => {
      await page.goto("/dev-preview/error");

      await expect(page.getByRole("heading", { name: "잠시 문제가 생겼습니다." })).toBeVisible();
      await expect(page.getByText(/계속되면 고객센터/)).toBeVisible();
    });

    test("관리 화면에서 나면 관리 틀 안에 글과 [이전 화면] 하나만 보인다", async ({ page }) => {
      await login(page);
      await page.goto("/admin/dev-error");

      await expect(
        page.getByRole("heading", { name: "화면을 불러오지 못했습니다." }),
      ).toBeVisible();
      await openAdminGroup(page, "제품");
      await expect(page.getByRole("link", { name: "제품 관리" })).toBeVisible();
      await expect(page.getByRole("main").getByRole("button")).toHaveText(["이전 화면"]);

      await page.getByRole("button", { name: "이전 화면" }).click();
      await expect(page).toHaveURL(/\/admin\/product$/);
    });
  });
});

test.describe("고객의 관리 화면 접근", () => {
  // 관리 API 가 403 을 주는 것은 이 테스트가 일부러 만든 상황이다
  test.use({ expectedConsoleErrors: [/status of 403/] });

  // 고객이 관리 화면 주소로 들어오면 없는 주소와 같은 404 를 보여, 관리 화면이 있다는 것도 드러내지 않는다
  test("고객 계정으로 관리 화면에 들어가면 없는 페이지로 보이고 관리 화면 틀도 보이지 않는다", async ({
    page,
  }) => {
    // 고객 계정을 만들려면 본인확인이 필요해서, 내 정보 응답만 고객으로 바꿔 끼운다
    // 내 정보를 확인하는 동안 숨겨 그려 둔 화면이 관리 API 를 부르도록, 응답을 조금 늦게 준다
    await page.route("**/api/v1/auth/me", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.fulfill({
        json: {
          success: true,
          data: { id: 9999, userId: "customer", name: "고객", role: "CUSTOMER" },
          message: null,
          timestamp: new Date().toISOString(),
        },
      });
    });

    // 관리 API 는 실제 서버처럼 403 으로 답한다. 이때 권한 없음 안내도 뜨면 안 된다
    await page.route("**/api/v1/admin/**", (route) =>
      route.fulfill({
        status: 403,
        json: { success: false, code: "FORBIDDEN", message: "권한이 없습니다.", timestamp: "" },
      }),
    );

    await page.goto("/admin/product");
    // 권한 없음 안내는 403 을 받은 뒤 언제든 잠깐(3초) 떴다 사라진다. 들어온 뒤 3초 동안 한 번도 뜨지 않아야 한다
    const permissionToastShown = page
      .getByText(/권한이 없습니다/)
      .waitFor({ timeout: 3000 })
      .then(
        () => true,
        () => false,
      );

    await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다." })).toBeVisible();
    await expect(page.getByRole("link", { name: /관리/ })).toHaveCount(0);
    expect(await permissionToastShown).toBe(false);
  });
});

test.describe("분류 순서 바꾸기 실패", () => {
  // 일부러 500 을 준다
  test.use({ expectedConsoleErrors: [/status of 500/] });

  test("순서를 바꾸다 서버 오류가 나면 표 위에 남는 빨간 안내를 보인다", async ({ page }) => {
    await login(page);
    // 대분류 둘을 보여 주고, 순서 저장은 서버 오류로 답한다
    const big = (id: number, name: string, abbr: string) => ({
      id,
      name,
      abbr,
      sortOrder: id,
      productCount: 0,
      children: [],
    });
    await page.route("**/api/v1/admin/category", (route) =>
      route.request().method() === "GET"
        ? route.fulfill({
            json: {
              success: true,
              data: [big(990001, "시험 대분류 1", "XA"), big(990002, "시험 대분류 2", "XB")],
              message: null,
              timestamp: "",
            },
          })
        : route.fallback(),
    );
    await page.route("**/api/v1/admin/category/order", (route) =>
      route.fulfill({
        status: 500,
        json: {
          success: false,
          code: "INTERNAL_ERROR",
          message: "순서를 바꾸지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
          timestamp: "",
        },
      }),
    );
    await openAdminGroup(page, "제품");
    await page.getByRole("link", { name: "분류 관리" }).click();

    await page.getByRole("button", { name: "시험 대분류 2 위로" }).click();

    const notice = page.getByRole("alert").filter({ hasText: "순서를 바꾸지 못했습니다." });
    await expect(notice).toBeVisible();
    await page.waitForTimeout(3500);
    await expect(notice).toBeVisible();
  });
});

test.describe("분류 관리", () => {
  test.beforeEach(async ({ page }) => {
    await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  });

  test.describe("불러오기 실패", () => {
    // 일부러 낸 500 을 브라우저가 콘솔 오류로 남긴다
    test.use({ expectedConsoleErrors: [/status of 500/] });

    test("분류를 불러오지 못하면 [다시 시도] 로 다시 읽는다", async ({ page }) => {
      // 앞의 새로고침이 다 끝난 뒤에 다시 새로고침한다. 도중에 하면 브라우저가 끊긴 요청을 콘솔 오류로 남긴다
      await expect(page.getByRole("region", { name: "대분류" })).toBeVisible();

      // [다시 시도] 를 누르기 전까지는 서버 오류로 바꾼다 (화면이 한 번 더 시도하는 것까지 실패시킨다)
      let failing = true;
      await page.route("**/api/v1/admin/category", (route) =>
        failing
          ? route.fulfill({
              status: 500,
              json: { success: false, code: "INTERNAL_ERROR", message: "서버 오류" },
            })
          : route.continue(),
      );

      await page.reload();
      await expect(page.getByText("분류를 불러오지 못했습니다.")).toBeVisible();

      failing = false;
      await page.getByRole("button", { name: "다시 시도" }).click();

      await expect(page.getByRole("heading", { name: "분류 관리" })).toBeVisible();
      await expect(page.getByRole("region", { name: "대분류" })).toBeVisible();
    });
  });
});
