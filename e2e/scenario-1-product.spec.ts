import type { Page } from "@playwright/test";
import { CATEGORIES, PRODUCTS, type ProductKey } from "./data/catalog";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import { ensureCategories, expectToast, pick, upsertProduct } from "./helpers/productAdmin";

// 제품 흐름: 관리자가 분류를 만들고 매장 제품 10개를 실제 사진과 함께 화면에서 등록하면, 고객이 목록·검색·상세에서 그대로 본다.
// 관리자가 값을 고치면 고객 화면에 바로 바뀌고, 다 팔린 중고품은 정리한다.
// 이미 있는 제품은 다시 만들지 않고 수정 화면에서 카탈로그 값으로 맞춘다 (재고 조사). 만든 데이터는 지우지 않는다
test.describe.configure({ mode: "serial" });

const ids = {} as Record<ProductKey, number>;

const card = (page: Page, key: ProductKey) =>
  page
    .getByRole("region", { name: "제품 목록" })
    .getByRole("listitem")
    .filter({ has: page.locator(`a[href="/product/${ids[key]}"]`) });

test("관리자가 분류를 만들고 매장 제품 10개를 사진·사양·옵션과 함께 등록한다", async ({ page }) => {
  test.setTimeout(6 * 60_000);
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  await ensureCategories(page, CATEGORIES);

  for (const key of Object.keys(PRODUCTS) as ProductKey[]) {
    ids[key] = await upsertProduct(page, key, PRODUCTS[key]);
  }

  // 상품 코드는 분류 약어로 만들어진다 (작업대·싱크대 WK + 작업대 WT), 옵션마다 끝 번호가 붙는다
  await page.goto(`/admin/product/${ids.worktable}/edit`);
  await expect(page.getByText(/^WKWT-\d{5}-01$/)).toBeVisible();
  await expect(page.getByText(/^WKWT-\d{5}-03$/)).toBeVisible();
});

test("분류 관리에서 중분류의 제품 수를 누르면 그 분류의 제품이 옆 패널에 보인다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  await page
    .getByRole("region", { name: "대분류" })
    .getByRole("button", { name: "작업대·싱크대", exact: true })
    .click();
  await page
    .getByRole("region", { name: "중분류" })
    .getByRole("button", { name: /^작업대 제품 \d+개 조회$/ })
    .click();

  const panel = page.getByRole("dialog", { name: "작업대 제품" });
  await expect(panel.getByText(`#${ids.worktable}`)).toBeVisible();
  await expect(panel.getByText(`#${ids.usedTable}`)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("제품이 연결된 중분류는 이름은 고칠 수 있지만 약어(상품 코드 앞자리)는 잠긴다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  await page
    .getByRole("region", { name: "대분류" })
    .getByRole("button", { name: "냉장·냉동", exact: true })
    .click();
  const mids = page.getByRole("region", { name: "중분류" });
  await mids
    .getByRole("row")
    .filter({ hasText: "RFSC" })
    .getByRole("button", { name: "수정" })
    .click();

  const editing = mids.getByRole("row").filter({ has: page.getByRole("button", { name: "저장" }) });
  await expect(editing.getByRole("textbox", { name: "약어" })).toBeDisabled();
  await expect(editing.getByText("제품 있음 · 못 바꿈")).toBeVisible();
  await expect(editing.getByRole("textbox", { name: "이름" })).toBeEnabled();
  await editing.getByRole("button", { name: "취소" }).click();
  await expect(mids.getByRole("row").filter({ hasText: "RFSC" })).toContainText("쇼케이스");
});

test("고객이 신제품 목록에서 제조사·판매가·할인을 본다", async ({ page }) => {
  await loginAsCustomer(page, "/product/new");

  // 옵션마다 가격이 다르면 가장 싼 값에 ~ 를 붙인다
  await expect(card(page, "worktable")).toContainText("대성스텐");
  await expect(card(page, "worktable")).toContainText("138,000원~");
  await expect(card(page, "sink")).toContainText("226,000원");
  await expect(card(page, "sink")).not.toContainText("~");
  await expect(card(page, "induction")).toContainText("키친아트");
  // 정액 할인: 정상가 취소선과 할인된 판매가
  await expect(card(page, "icemaker").locator("s")).toHaveText("4,860,000원");
  await expect(card(page, "icemaker")).toContainText("4,050,000원");
  // 재고품은 신제품 목록에 없다
  await expect(card(page, "gasRange")).toHaveCount(0);
});

test("고객이 재고·중고품 목록에서 거르고 정렬한다. 다 팔린 중고품은 보이지 않는다", async ({
  page,
}) => {
  await loginAsCustomer(page, "/product/stock");

  await expect(card(page, "gasRange")).toContainText("재고품");
  await expect(card(page, "showcase")).toContainText("1,500,000원~");
  await expect(card(page, "usedShelf")).toContainText("중고품");
  await expect(card(page, "usedTable")).toHaveCount(0);

  // 중고품만 거르면 주소에 남는다
  await page
    .getByRole("complementary")
    .getByRole("link", { name: /^중고품/ })
    .click();
  await expect(page).toHaveURL(/salesType=USED/);
  await expect(card(page, "usedShelf")).toBeVisible();
  await expect(card(page, "warmer")).toHaveCount(0);

  // 초기화하고 낮은 가격순으로 보면 중고 상부선반(80,000원)이 맨 앞이다
  await page.getByRole("complementary").getByRole("link", { name: "초기화" }).click();
  await page
    .getByRole("region", { name: "제품 목록" })
    .getByRole("link", { name: "낮은 가격순" })
    .click();
  await expect(page).toHaveURL(/orderBy=PRICE_ASC/);
  await expect(
    page.getByRole("region", { name: "제품 목록" }).getByRole("listitem").first(),
  ).toContainText(PRODUCTS.usedShelf.name);
});

test("고객이 머리글 검색창으로 찾고, 없으면 검색어를 넣어 알려 준다", async ({ page }) => {
  await loginAsCustomer(page, "/product/new");
  const search = page.getByRole("banner").getByRole("searchbox", { name: "검색어" });

  await search.fill("제빙기");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/search\?keyword=/);
  await expect(card(page, "icemaker")).toBeVisible();
  await expect(card(page, "worktable")).toHaveCount(0);

  await search.fill("전기오븐 컨벡션");
  await search.press("Enter");
  await expect(page.getByText("‘전기오븐 컨벡션’에 맞는 제품이 없습니다")).toBeVisible();
});

test("고객이 재고품 상세에서 품절 옵션은 못 고르고, 할인·남은 수량·사양·상세 사진을 본다", async ({
  page,
}) => {
  await loginAsCustomer(page, `/product/${ids.gasRange}`);
  await expect(page.getByRole("heading", { level: 1, name: PRODUCTS.gasRange.name })).toBeVisible();

  // 살 수 있는 옵션(900)이 처음 골라진다. 10% 할인과 남은 3개
  const size = page.getByRole("combobox", { name: "사이즈" });
  await expect(size).toHaveText("900×600×450 mm");
  await expect(page.getByText("10%", { exact: true })).toBeVisible();
  await expect(page.locator("s").filter({ hasText: "1,620,000원" })).toBeVisible();
  await expect(page.getByText("1,458,000원").first()).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^3개$/ })).toBeVisible();

  await size.click();
  const soldOut = page.getByRole("option").filter({ hasText: "600×600×450 mm" });
  await expect(soldOut).toContainText("품절");
  await expect(soldOut).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");

  const info = page.getByRole("region", { name: "상품 상세정보" });
  await expect(info.getByRole("rowheader")).toHaveText([
    "제품명",
    "제조사",
    "상품 코드",
    "원산지",
    "사이즈",
    "재질",
    "화력",
    "가스",
    "화구",
  ]);
  await expect(info.getByRole("row").filter({ hasText: "재질" })).toContainText("스테인리스");

  await page
    .getByRole("navigation", { name: "상세 구역" })
    .getByRole("link", { name: "상품설명" })
    .click();
  const description = page.getByRole("region", { name: "상품설명" });
  await expect(description.locator("img")).toHaveCount(2);
  await expect(description.getByText("국물받이는 빼서 씻을 수 있습니다.")).toBeVisible();
});

test("고객이 신제품 상세에서 옵션을 바꾸면 상품 코드·가격이 그 옵션으로 바뀐다", async ({
  page,
}) => {
  await loginAsCustomer(page, `/product/${ids.worktable}`);

  const qty = page.getByLabel("수량", { exact: true }).locator("visible=true");
  await page.getByRole("button", { name: "더하기" }).click();
  await expect(qty).toHaveText("2");
  // 신제품은 남은 수량을 보이지 않는다
  await expect(page.getByText("남은 수량")).toHaveCount(0);

  await page.getByRole("combobox", { name: "사이즈" }).click();
  await page.getByRole("option").filter({ hasText: "1,500×600×800 mm" }).click();
  // 옵션을 바꾸면 수량은 1 로 돌아가고 정액 할인이 보인다
  await expect(qty).toHaveText("1");
  await expect(page.getByText("-8,000원", { exact: true })).toBeVisible();
  await expect(page.locator("s").filter({ hasText: "198,000원" })).toBeVisible();
  await expect(page.getByText("총 상품금액")).toContainText("190,000원");
  await expect(
    page.getByRole("region", { name: "상품 상세정보" }).getByText(/^WKWT-\d{5}-03$/),
  ).toBeVisible();
});

test("관리자가 제품을 찾아 할인·재고를 고치면 고객 화면에 바로 바뀐다", async ({ page }) => {
  await login(page, "/login?redirect=/admin/product");

  await page.getByRole("textbox", { name: "검색어" }).fill("스시 쇼케이스");
  await page.getByRole("textbox", { name: "검색어" }).press("Enter");
  await expect(page).toHaveURL(/keyword=/);
  const row = page.getByRole("row").filter({ hasText: `#${ids.showcase}` });
  await expect(row).toContainText("UDS-1500SC");
  await row.getByRole("link", { name: PRODUCTS.showcase.name }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/product/${ids.showcase}/edit$`));

  // 연말 행사: 1500 은 5% 할인
  await page
    .getByRole("group", { name: "1번 할인 종류" })
    .getByRole("button", { name: "%" })
    .click();
  await page.getByRole("textbox", { name: "1번 할인 값", exact: true }).fill("5");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expectToast(page, "저장했습니다.");

  await page.goto(`/product/${ids.showcase}`);
  await expect(page.getByText("5%", { exact: true })).toBeVisible();
  await expect(page.getByText("1,425,000원").first()).toBeVisible();
  await page.getByRole("combobox", { name: "사이즈" }).click();
  await page.getByRole("option").filter({ hasText: "1,800×400×320 mm" }).click();
  await expect(page.getByRole("definition").filter({ hasText: /^2개$/ })).toBeVisible();
});

test("관리자가 판매 구분·분류로 제품을 거르면 주소에 남고, 초기화하면 지워진다", async ({
  page,
}) => {
  await login(page, "/login?redirect=/admin/product");

  await page.getByRole("radio", { name: "재고품" }).click();
  await expect(page).toHaveURL(/salesType=STOCK/);
  await pick(page, "대분류", "냉장·냉동");
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(page).toHaveURL(/categoryId=\d+/);
  await expect(page.getByRole("row").filter({ hasText: `#${ids.showcase}` })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: `#${ids.brothFridge}` })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: `#${ids.gasRange}` })).toHaveCount(0);

  await page.getByRole("button", { name: "초기화" }).first().click();
  await expect(page).toHaveURL(/\/admin\/product$/);
  await expect(page.getByRole("row").filter({ hasText: `#${ids.gasRange}` })).toBeVisible();
});

test("관리자가 다 팔린 중고품을 목록에서 골라 삭제하면 고객 상세도 없어진다", async ({ page }) => {
  await login(page, "/login?redirect=/admin/product");
  await page.getByRole("radio", { name: "중고품" }).click();
  await expect(page).toHaveURL(/salesType=USED/);

  const remove = page.getByRole("button", { name: /^선택 삭제/ });
  await expect(remove).toBeDisabled();
  const row = page.getByRole("row").filter({ hasText: `#${ids.usedTable}` });
  await expect(row).toContainText("품절");
  await row.getByRole("checkbox", { name: `${PRODUCTS.usedTable.name} 고르기` }).check();
  await expect(remove).toHaveText("선택 삭제 (1)");
  await remove.click();

  const ask = page.getByRole("dialog", { name: "제품을 삭제할까요?" });
  await expect(ask).toContainText(PRODUCTS.usedTable.name);
  await ask.getByRole("button", { name: "삭제" }).click();
  await expectToast(page, "제품 1개를 삭제했습니다.");
  await expect(row).toHaveCount(0);

  const response = await page.request.get(`/api/v1/product/${ids.usedTable}`);
  expect(response.status()).toBe(404);
});
