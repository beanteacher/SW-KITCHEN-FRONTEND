import { resolve } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { CATEGORIES, PRODUCTS, type ProductKey } from "./data/catalog";
import { MORE_BY_API, MORE_BY_SCREEN, MORE_PRODUCTS } from "./data/catalogMore";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import {
  categoryIds,
  createProductByApi,
  ensureCategories,
  expectToast,
  pick,
  renameCategory,
  registerProduct,
} from "./helpers/productAdmin";

// 제품 흐름: 관리자가 분류를 만들고 매장 제품 100개(화면 50개 + API 50개)를 실제 사진과 함께 등록하면, 고객이 목록·검색·상세에서 그대로 본다.
// 만들기 → 지우기 → 다시 만들기 → 10개 중 5개 고치기 순서로, 끝나면 정리된 데이터가 남는다. 고친 값은 고객 화면에 바로 바뀐다.
// 시작할 때 데이터를 비우므로 늘 새로 등록한다 (이름이 같은 다른 모델도 따로 등록된다)
test.describe.configure({ mode: "serial" });

const ids = {} as Record<ProductKey, number>;

// 제품이 100개라 목록 첫 쪽에 없을 수 있다. 그 제품 이름으로 검색한 결과에서 카드를 집는다
async function findCard(page: Page, key: ProductKey) {
  await page.goto(`/search?keyword=${encodeURIComponent(PRODUCTS[key].name)}`);
  return card(page, key);
}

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
    ids[key] = await registerProduct(page, key, PRODUCTS[key]);
  }

  // 상품 코드는 분류 약어로 만들어진다 (작업대·싱크대 WK + 작업대 WT), 옵션마다 끝 번호가 붙는다
  await page.goto(`/admin/product/${ids.worktable}/edit`);
  await expect(page.getByText(/^WKWT-\d{5}-01$/)).toBeVisible();
  await expect(page.getByText(/^WKWT-\d{5}-03$/)).toBeVisible();
});

test("관리자가 제품 40개를 더 화면에서 등록한다", async ({ page }) => {
  test.setTimeout(12 * 60_000);
  await login(page, "/login?redirect=/admin/product");
  for (const product of MORE_BY_SCREEN) await registerProduct(page, product.key, product);
});

test("나머지 50개는 관리자 API 로 한꺼번에 등록하고(사진은 로컬 S3), 관리 목록이 100개가 된다", async ({
  page,
}) => {
  test.setTimeout(5 * 60_000);
  await login(page, "/login?redirect=/admin/product");
  const categories = await categoryIds(page);
  for (const product of MORE_BY_API) {
    await createProductByApi(page, product.key, product, categories);
  }

  await page.reload();
  await expect(page.getByText(/검색 결과/)).toContainText(String(10 + MORE_PRODUCTS.length));
  // API 로 넣은 제품도 사진이 로컬 S3 에서 열린다
  await page.goto(`/search?keyword=${encodeURIComponent(MORE_BY_API[0].name)}`);
  // 카드 사진은 꾸밈용(alt="")이라 이미지 역할이 없어 태그로 집는다
  const image = page.getByRole("region", { name: "제품 목록" }).locator("img").first();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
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

test("잘못 만든 분류는 지우고, 하위 분류나 제품이 있는 분류는 삭제를 막는다", async ({ page }) => {
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  const bigs = page.getByRole("region", { name: "대분류" });
  const mids = page.getByRole("region", { name: "중분류" });
  const add = async (panel: Locator, name: string, abbr: string) => {
    const row = panel.getByRole("row").last();
    await row.getByRole("textbox", { name: "이름", exact: true }).fill(name);
    await row.getByRole("textbox", { name: "약어", exact: true }).fill(abbr);
    await row.getByRole("button", { name: "추가" }).click();
    await expectToast(page, `"${name}" 분류를 추가했습니다.`);
  };
  const remove = async (panel: Locator, name: string) => {
    await panel
      .getByRole("row")
      .filter({ hasText: name })
      .getByRole("button", { name: "삭제" })
      .click();
    await page
      .getByRole("dialog", { name: "분류를 삭제할까요?" })
      .getByRole("button", { name: "삭제" })
      .click();
    await expectToast(page, `"${name}" 분류를 삭제했습니다.`);
  };

  // 소모품 분류를 만들었다가, 이 매장은 소모품을 팔지 않기로 해 지운다
  await add(bigs, "주방 소모품", "KS");
  await bigs.getByRole("button", { name: "주방 소모품", exact: true }).click();
  // 중분류 표를 다 받아 빈 표 안내가 뜬 뒤에 친다. 받는 도중에 치면 추가 줄이 새로 그려져 친 글자가 사라진다
  await expect(mids).toContainText("중분류가 없습니다.");
  await add(mids, "행주·수세미", "CL");
  await expect(mids.getByRole("row").filter({ hasText: "KSCL" })).toBeVisible();

  // 하위 분류가 있으면 대분류를 지울 수 없다
  await bigs
    .getByRole("row")
    .filter({ hasText: "주방 소모품" })
    .getByRole("button", { name: "삭제" })
    .click();
  const blocked = page.getByRole("dialog", { name: "삭제 불가" });
  await expect(blocked).toContainText("중분류가 1개 있어 삭제할 수 없습니다.");
  await blocked.getByRole("button", { name: "확인" }).click();

  await remove(mids, "행주·수세미");
  await remove(bigs, "주방 소모품");
  await expect(bigs.getByRole("button", { name: "주방 소모품", exact: true })).toHaveCount(0);

  // 제품이 있는 중분류는 지울 수 없고, 그 제품을 볼 수 있게 안내한다
  await bigs.getByRole("button", { name: "냉장·냉동", exact: true }).click();
  await mids
    .getByRole("row")
    .filter({ hasText: "RFIM" })
    .getByRole("button", { name: "삭제" })
    .click();
  const hasProducts = page.getByRole("dialog", { name: "삭제 불가" });
  await expect(hasProducts).toContainText("[제품 조회]에서 제품을 삭제하거나");
  await hasProducts.getByRole("button", { name: "제품 조회" }).click();
  const panel = page.getByRole("dialog", { name: "제빙기 제품" });
  await expect(panel.getByText(`#${ids.icemaker}`)).toBeVisible();
  await page.keyboard.press("Escape");
});

test("중분류 이름을 바꾸고 대분류 순서를 바꾸면 저장되어 새로 고쳐도 그대로다. 제품이 있는 분류의 약어는 잠긴다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  const bigs = page.getByRole("region", { name: "대분류" });
  const mids = page.getByRole("region", { name: "중분류" });

  // 육수냉장고에 슬러시 기계도 같이 팔게 되어 이름을 넓힌다
  await bigs.getByRole("button", { name: "냉장·냉동", exact: true }).click();
  const broth = mids.getByRole("row").filter({ hasText: "RFBR" });
  await broth.getByRole("button", { name: "수정" }).click();
  const editing = mids.getByRole("row").filter({ has: page.getByRole("button", { name: "저장" }) });
  await expect(editing.getByRole("textbox", { name: "약어" })).toBeDisabled();
  await expect(editing.getByText("제품 있음 · 못 바꿈")).toBeVisible();
  await editing.getByRole("button", { name: "취소" }).click();
  await renameCategory(page, mids, broth, "육수·슬러시 냉장고");

  // 조리기기를 한 칸 올린다 (이미 맨 위면 한 칸 내린다)
  const names = async () =>
    (await bigs.getByRole("row").allInnerTexts())
      .map((text) => ["냉장·냉동", "작업대·싱크대", "조리기기"].find((name) => text.includes(name)))
      .filter(Boolean);
  const before = await names();
  const up = bigs.getByRole("button", { name: "조리기기 위로" });
  await (
    (await up.isEnabled()) ? up : bigs.getByRole("button", { name: "조리기기 아래로" })
  ).click();
  await expect.poll(names).not.toEqual(before);
  const after = await names();

  await page.reload();
  await expect.poll(names).toEqual(after);
  await bigs.getByRole("button", { name: "냉장·냉동", exact: true }).click();
  await expect(mids.getByRole("row").filter({ hasText: "RFBR" })).toContainText(
    "육수·슬러시 냉장고",
  );
});

test("튀김기 분류에서 잘못 등록한 제품 3개를 골라 한꺼번에 지우고, 다시 등록한다", async ({
  page,
}) => {
  test.setTimeout(3 * 60_000);
  const fryers = MORE_PRODUCTS.filter((product) => product.category[1] === "튀김기").slice(0, 3);
  await login(page, "/login?redirect=/admin/product");
  await pick(page, "대분류", "조리기기");
  await pick(page, "중분류", "튀김기");
  await expect(page).toHaveURL(/categoryId=\d+/);

  const remove = page.getByRole("button", { name: /^선택 삭제/ });
  for (const product of fryers) {
    await page.getByRole("checkbox", { name: `${product.name} 고르기` }).check();
  }
  await expect(remove).toHaveText("선택 삭제 (3)");
  await remove.click();
  const ask = page.getByRole("dialog", { name: "제품을 삭제할까요?" });
  await expect(ask).toContainText("제품 3개를 삭제합니다.");
  await ask.getByRole("button", { name: "삭제" }).click();
  await expectToast(page, "제품 3개를 삭제했습니다.");
  for (const product of fryers) {
    await expect(page.getByRole("link", { name: product.name, exact: true })).toHaveCount(0);
  }

  // 사진·옵션을 다시 정리해 새로 등록하면 그 분류에 다시 보인다
  for (const product of fryers) await registerProduct(page, product.key, product);
  await page.goto("/admin/product");
  await pick(page, "대분류", "조리기기");
  await pick(page, "중분류", "튀김기");
  for (const product of fryers) {
    await expect(page.getByRole("link", { name: product.name, exact: true })).toBeVisible();
  }
});

test("고객이 신제품 목록에서 제조사·판매가·할인을 본다", async ({ page }) => {
  await loginAsCustomer(page, "/product/new");
  // 한 쪽에 36개씩, 여러 쪽으로 나뉜다
  await expect(page.getByRole("region", { name: "제품 목록" }).getByRole("listitem")).toHaveCount(
    36,
  );
  await expect(page.getByRole("navigation", { name: "페이지" })).toBeVisible();

  // 옵션마다 가격이 다르면 가장 싼 값에 ~ 를 붙인다
  await expect(await findCard(page, "worktable")).toContainText("대성스텐");
  await expect(card(page, "worktable")).toContainText("138,000원~");
  await expect(await findCard(page, "sink")).toContainText("226,000원");
  await expect(card(page, "sink")).not.toContainText("~");
  await expect(await findCard(page, "induction")).toContainText("키친아트");
  // 정액 할인: 정상가 취소선과 할인된 판매가
  await expect((await findCard(page, "icemaker")).locator("s")).toHaveText("4,860,000원");
  await expect(card(page, "icemaker")).toContainText("4,050,000원");
});

test("고객이 재고·중고품 목록에서 거르고 정렬한다. 다 팔린 중고품은 보이지 않는다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  await expect(await findCard(page, "gasRange")).toContainText("재고품");
  await expect(await findCard(page, "showcase")).toContainText("1,500,000원~");
  await expect(await findCard(page, "usedShelf")).toContainText("중고품");
  await expect(await findCard(page, "usedTable")).toHaveCount(0);

  // 중고품만 거르면 주소에 남고 중고품만 보인다
  await page.goto("/product/stock");
  await page
    .getByRole("complementary")
    .getByRole("link", { name: /^중고품/ })
    .click();
  await expect(page).toHaveURL(/salesType=USED/);
  const list = page.getByRole("region", { name: "제품 목록" }).getByRole("listitem");
  await expect(list.first()).toBeVisible();
  for (const text of await list.allInnerTexts()) expect(text).toContain("중고품");

  // 초기화하고 낮은 가격순으로 보면 앞쪽 카드 값이 커지는 순서다
  await page.getByRole("complementary").getByRole("link", { name: "초기화" }).click();
  await page
    .getByRole("region", { name: "제품 목록" })
    .getByRole("link", { name: "낮은 가격순" })
    .click();
  await expect(page).toHaveURL(/orderBy=PRICE_ASC/);
  await expect
    .poll(async () => {
      const prices = (await list.allInnerTexts()).slice(0, 8).map((text) => {
        const won = [...text.matchAll(/([\d,]+)원/g)].map((match) =>
          Number(match[1].replace(/,/g, "")),
        );
        return won[won.length - 1];
      });
      return prices.length > 1 && prices.every((price, i) => i === 0 || prices[i - 1] <= price);
    })
    .toBe(true);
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

test("관리자가 제품 10개 가운데 5개를 고치면 고객 화면에 바로 바뀐다", async ({ page }) => {
  test.setTimeout(3 * 60_000);
  await login(page, "/login?redirect=/admin/product");
  const open = async (key: ProductKey) => {
    await page.goto(`/admin/product/${ids[key]}/edit`);
    await expect(page.getByRole("textbox", { name: "제품명", exact: true })).toHaveValue(
      PRODUCTS[key].name,
    );
  };
  const save = async () => {
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expectToast(page, "저장했습니다.");
  };
  const box = (name: string) => page.getByRole("textbox", { name, exact: true });

  // 1) 작업대: 1800 사이즈를 새로 들여온다 (옵션 추가)
  await open("worktable");
  await page.getByRole("button", { name: "+ 옵션 추가" }).click();
  await box("4번 제조사 모델명").fill("DS-WT1860");
  await box("4번 가로 mm").fill("1800");
  await box("4번 깊이 mm").fill("600");
  await box("4번 높이 mm").fill("800");
  await box("4번 정상가").fill("228000");
  await page
    .getByRole("button", { name: "4번 옵션 대표 이미지 올리기" })
    .locator("xpath=following-sibling::input[@type='file']")
    .setInputFiles(resolve("e2e/assets/photos/worktable/main.jpg"));
  await expect(page.getByRole("button", { name: "4번 옵션 대표 이미지 변경" })).toBeVisible();
  await save();
  await expect(page.getByText(/^WKWT-\d{5}-04$/)).toBeVisible();

  // 2) 싱크대: 설명을 고치고, 배수 항목을 맨 위로 올린다 (사양 순서)
  await open("sink");
  await page.getByRole("button", { name: "3번 항목 위로" }).click();
  await page.getByRole("button", { name: "2번 항목 위로" }).click();
  await expect(box("1번 항목")).toHaveValue("배수");
  await box("설명 글").fill(
    `${PRODUCTS.sink.description}\n수전 구멍은 왼쪽 뒤에 하나 뚫려 있습니다.`,
  );
  await save();

  // 3) 가마솥 렌지: 900 이 2대 더 들어왔고, 할인을 15%로 키운다
  await open("gasRange");
  const stock = box("2번 재고");
  await stock.fill(String(Number(await stock.inputValue()) + 2));
  await box("2번 할인 값").fill("15");
  await save();

  // 4) 눈꽃 제빙기: 할인을 60만 원으로 줄인다
  await open("icemaker");
  await box("1번 할인 값").fill("600000");
  await save();

  // 5) 스시 쇼케이스: 1800 은 단종돼 옵션을 지운다
  await open("showcase");
  await page.getByRole("button", { name: "2번 옵션 삭제", exact: true }).click();
  await expect(page.getByText("저장하면 삭제")).toBeVisible();
  await save();
  await expect(page.getByRole("button", { name: /^2번 옵션 삭제/ })).toHaveCount(0);

  // 고객 화면에서 바뀐 값을 본다
  const sizes = async (key: ProductKey) => {
    await page.goto(`/product/${ids[key]}`);
    await page.getByRole("combobox", { name: "사이즈" }).click();
    const options = await page.getByRole("option").allInnerTexts();
    await page.keyboard.press("Escape");
    return options.join(" / ");
  };
  expect(await sizes("worktable")).toContain("1,800×600×800 mm");
  expect(await sizes("showcase")).not.toContain("1,800×400×320 mm");

  await page.goto(`/product/${ids.sink}`);
  await expect(
    page.getByRole("region", { name: "상품 상세정보" }).getByRole("rowheader").nth(6),
  ).toHaveText("배수");
  await page
    .getByRole("navigation", { name: "상세 구역" })
    .getByRole("link", { name: "상품설명" })
    .click();
  await expect(page.getByText("수전 구멍은 왼쪽 뒤에 하나 뚫려 있습니다.")).toBeVisible();

  await page.goto(`/product/${ids.gasRange}`);
  await expect(page.getByText("15%", { exact: true })).toBeVisible();
  await expect(page.getByText("1,377,000원").first()).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: /^5개$/ })).toBeVisible();

  await page.goto(`/product/${ids.icemaker}`);
  await expect(page.getByText("4,260,000원").first()).toBeVisible();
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

  const filtered = await page.getByText(/검색 결과 \d+건/).innerText();
  await page.getByRole("button", { name: "초기화" }).first().click();
  await expect(page).toHaveURL(/\/admin\/product$/);
  // 조건이 지워져 전체 제품(100개)이 다시 보인다
  await expect(page.getByRole("radio", { name: "전체" })).toBeChecked();
  await expect(page.getByText(/검색 결과 \d+건/)).not.toHaveText(filtered);
  await expect(page.getByText(/검색 결과 \d+건/)).toContainText(String(10 + MORE_PRODUCTS.length));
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
