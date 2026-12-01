import { CATEGORIES, PRODUCTS, type ProductKey } from "./data/catalog";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import { ensureCategories, expectToast, registerProduct } from "./helpers/productAdmin";

// 제품 흐름: 관리자가 분류를 만들고 매장 제품을 화면에서 등록하면, 고객이 목록·검색·상세에서 그대로 본다.
// 관리자가 값을 고치면 고객 화면에 바로 바뀌고, 다 팔린 중고품은 정리한다. 만든 데이터는 지우지 않고 남긴다
test.describe.configure({ mode: "serial" });

// 이번 실행에서 등록한 제품 번호. 같은 이름이 지난 실행에도 있을 수 있어 번호로 집는다
const ids = {} as Record<ProductKey, number>;

const card = (page: import("@playwright/test").Page, key: ProductKey) =>
  page
    .getByRole("region", { name: "제품 목록" })
    .getByRole("listitem")
    .filter({ has: page.locator(`a[href="/product/${ids[key]}"]`) });

test("관리자가 분류를 만들고 매장 제품 8개를 등록 화면에서 하나씩 등록한다", async ({ page }) => {
  test.setTimeout(5 * 60_000);
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  await ensureCategories(page, CATEGORIES);

  for (const key of Object.keys(PRODUCTS) as ProductKey[]) {
    ids[key] = await registerProduct(page, PRODUCTS[key]);
  }

  // 등록한 제품은 상품 코드가 분류 약어로 만들어진다 (작업대·싱크대 WK + 작업대 WT)
  await page.goto(`/admin/product/${ids.worktable}/edit`);
  await expect(page.getByRole("heading", { name: "제품 수정" })).toBeVisible();
  await expect(page.getByText(/^WKWT-\d{5}-01$/)).toBeVisible();
  await expect(page.getByText(/^WKWT-\d{5}-03$/)).toBeVisible();
});

test("분류 관리에서 중분류의 제품 수를 누르면 그 분류에 등록한 제품이 옆 패널에 보인다", async ({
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

test("고객이 신제품·재고·중고품 목록과 검색에서 등록된 제품을 본다", async ({ page }) => {
  await loginAsCustomer(page, "/product/new");

  // 신제품: 제조사·판매가, 옵션마다 가격이 다르면 ~ 를 붙인다
  await expect(card(page, "worktable")).toContainText("대성스텐");
  await expect(card(page, "worktable")).toContainText("138,000원~");
  await expect(card(page, "sink")).toContainText("226,000원");
  await expect(card(page, "sink")).not.toContainText("~");
  // 정액 할인: 정상가 취소선과 할인 금액
  await expect(card(page, "icemaker").locator("s")).toHaveText("4,860,000원");
  await expect(card(page, "icemaker")).toContainText("4,050,000원");
  await expect(card(page, "griddle")).toHaveCount(0);

  // 재고·중고품: 판매 구분 표시. 모두 팔린 중고품은 보이지 않는다
  await page.getByRole("banner").getByRole("link", { name: "재고·중고품" }).click();
  await expect(card(page, "griddle")).toContainText("재고품");
  await expect(card(page, "fridge")).toContainText("1,290,000원~");
  await expect(card(page, "shelf")).toContainText("중고품");
  await expect(card(page, "usedTable")).toHaveCount(0);

  // 거르기: 중고품만
  await page
    .getByRole("complementary")
    .getByRole("link", { name: /^중고품/ })
    .click();
  await expect(page).toHaveURL(/salesType=USED/);
  await expect(card(page, "shelf")).toBeVisible();
  await expect(card(page, "griddle")).toHaveCount(0);

  // 검색: 머리글 검색창에서 Enter
  const search = page.getByRole("banner").getByRole("searchbox", { name: "검색어" });
  await search.fill("그리들");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/search\?keyword=/);
  await expect(card(page, "griddle")).toBeVisible();
  await expect(card(page, "worktable")).toHaveCount(0);
});

test("고객이 재고품 상세에서 품절 옵션은 못 고르고, 할인·남은 수량·사양·상세 설명을 본다", async ({
  page,
}) => {
  await loginAsCustomer(page, `/product/${ids.griddle}`);
  await expect(page.getByRole("heading", { level: 1, name: PRODUCTS.griddle.name })).toBeVisible();

  // 살 수 있는 옵션(1200)이 처음 골라진다. 10% 할인과 남은 3개
  const size = page.getByRole("combobox", { name: "사이즈" });
  await expect(size).toHaveText("1,200×600×300 mm");
  await expect(page.getByText("10%", { exact: true })).toBeVisible();
  await expect(page.locator("s").filter({ hasText: "1,150,000원" })).toBeVisible();
  await expect(page.getByText("1,035,000원").first()).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^3개$/ })).toBeVisible();

  await size.click();
  const soldOut = page.getByRole("option").filter({ hasText: "900×600×300 mm" });
  await expect(soldOut).toContainText("품절");
  await expect(soldOut).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");

  // 상품 상세정보: 고정 6줄 다음에 등록한 사양 순서대로
  const info = page.getByRole("region", { name: "상품 상세정보" });
  await expect(info.getByRole("rowheader")).toHaveText([
    "제품명",
    "제조사",
    "상품 코드",
    "원산지",
    "사이즈",
    "재질",
    "소비전력",
    "전원",
    "철판 두께",
  ]);
  await expect(info.getByRole("row").filter({ hasText: "재질" })).toContainText("스테인리스");

  // 상품설명: 상세 이미지 2장 다음에 설명 글
  await page
    .getByRole("navigation", { name: "상세 구역" })
    .getByRole("link", { name: "상품설명" })
    .click();
  const description = page.getByRole("region", { name: "상품설명" });
  await expect(description.locator("img")).toHaveCount(2);
  await expect(description.getByText("앞쪽 기름받이는 빼서 씻을 수 있습니다.")).toBeVisible();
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

test("관리자가 제품을 찾아 가격·재고를 고치면 고객 화면에 바로 바뀐다", async ({ page }) => {
  await login(page, "/login?redirect=/admin/product");

  // 검색어는 Enter 로 찾고 주소에 남는다
  await page.getByRole("textbox", { name: "검색어", exact: true }).fill("테이블 냉장고");
  await page.getByRole("textbox", { name: "검색어", exact: true }).press("Enter");
  await expect(page).toHaveURL(/keyword=/);
  const row = page.getByRole("row").filter({ hasText: `#${ids.fridge}` });
  await expect(row).toContainText("CWSM-150RT");

  // 제품명을 누르면 수정 화면으로 간다
  await row.getByRole("link", { name: PRODUCTS.fridge.name }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/product/${ids.fridge}/edit$`));
  await expect(page.getByRole("textbox", { name: "제품명", exact: true })).toHaveValue(
    PRODUCTS.fridge.name,
  );

  // 연말 할인: 1500 은 5% 할인, 1800 은 재고 1개 더 들어옴
  await page
    .getByRole("group", { name: "1번 할인 종류" })
    .getByRole("button", { name: "%" })
    .click();
  await page.getByRole("textbox", { name: "1번 할인 값", exact: true }).fill("5");
  await page.getByRole("textbox", { name: "2번 재고", exact: true }).fill("3");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expectToast(page, "저장했습니다.");

  await page.goto(`/product/${ids.fridge}`);
  await expect(page.getByText("5%", { exact: true })).toBeVisible();
  await expect(page.getByText("1,225,500원").first()).toBeVisible();
  await page.getByRole("combobox", { name: "사이즈" }).click();
  await page.getByRole("option").filter({ hasText: "1,800×700×800 mm" }).click();
  await expect(page.getByRole("definition").filter({ hasText: /^3개$/ })).toBeVisible();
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
