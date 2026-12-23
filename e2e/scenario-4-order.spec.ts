import { execFileSync } from "node:child_process";
import type { Locator, Page } from "@playwright/test";
import { PRODUCTS, type ProductKey } from "./data/catalog";
import type { PostcodeAddress } from "./data/estimates";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import { stubPostcode } from "./helpers/forms";
import { expectToast, pick } from "./helpers/productAdmin";

// 주문 흐름: 카카오 고객이 배송지를 저장하고, 제품 카드의 [담기]로 장바구니를 채워 카드·계좌 입금으로 주문한다.
// 관리자는 주문을 배송 준비 완료 → 운송장 등록 → 배송 완료로 넘기고, 다른 주문은 직원이 취소한다.
// 고객은 배송 완료 주문의 반품·교환을 신청하고, 관리자는 반품은 승인·교환은 거절한다.
// 견적 흐름(scenario-2)이 남긴 견적 완료 견적으로 견적 주문을 결제하고(직접 배달만), 계좌 입금 주문의 환불 대기 이체·
// 미입금 자동 취소·교환 승인·남은 수량이 모자란 교환도 본다.
// 결제 창(KCP)은 사람이 눌러야 해서, 백엔드를 E2E_FAKE_PAYMENT=true 로 켜 가짜 결제사를 쓰고 화면의 결제 창은 바로 끝난 것으로 바꿔 끼운다.
// 제품 흐름(scenario-1)이 등록한 제품을 쓴다. 만든 데이터는 남긴다
// 고객·관리자로 번갈아 들어가는 테스트가 많아 기본(30초)보다 넉넉히 둔다
test.describe.configure({ mode: "serial", timeout: 90_000 });

const HOME: PostcodeAddress = {
  zonecode: "12773",
  roadAddress: "경기 광주시 오포읍 문형산길 00",
  jibunAddress: "경기 광주시 오포읍 문형리 000",
  userSelectedType: "R",
  sido: "경기",
  sigungu: "광주시",
};
const WAREHOUSE: PostcodeAddress = {
  zonecode: "06236",
  roadAddress: "서울 강남구 테헤란로 000",
  jibunAddress: "서울 강남구 역삼동 000",
  userSelectedType: "R",
  sido: "서울",
  sigungu: "강남구",
};

const API = { "X-Requested-With": "XMLHttpRequest" };

// 이번 실행에서 만든 주문 (화면 주소의 번호와 주문 번호)
interface PlacedOrder {
  id: number;
  orderNo: string;
}
let delivered: PlacedOrder; // 카드 → 배송 완료 → 반품 승인·교환 거절
let byCustomer: PlacedOrder; // 계좌 입금 → 입금 전 고객 취소
let byStaff: PlacedOrder; // 카드 → 직원 취소 (자동 환불)
let estimateOrder: PlacedOrder; // 견적 주문 → 직접 배달 → 배송 완료
let deposited: PlacedOrder; // 계좌 입금 → 입금 → 직원 취소 → 환불 대기 → 환불 완료
let unpaid: PlacedOrder; // 계좌 입금 → 입금 기한 지남 → 자동 취소
let allStock: PlacedOrder; // 재고품을 남은 수량 모두 → 배송 완료 → 교환 신청 (남은 수량 모자람)

// 입금 기한을 기다릴 수 없어 로컬 DB 에서 기한을 지난 것으로 바꾼다 (정리 작업이 1분마다 돈다)
const MYSQL = [
  "exec",
  "-i",
  "sw-kitchen-backend-mysql-1",
  "mysql",
  "-usw_kitchen",
  "-psw_kitchen",
  "sw_kitchen",
];
const runSql = (sql: string) =>
  execFileSync("docker", MYSQL, { input: sql, stdio: ["pipe", "ignore", "ignore"] });

// 장바구니를 비운다. 앞 테스트([장바구니 담기])가 담아 둔 것이 다음 주문에 섞이지 않게 한다
async function clearCart(page: Page) {
  const response = await page.request.get("/api/v1/cart", { headers: API });
  const { data } = (await response.json()) as { data: { items: { productOptionId: number }[] } };
  const ids = data.items.map((item) => item.productOptionId);
  if (ids.length === 0) return;
  await page.request.delete(`/api/v1/cart/item?${ids.map((id) => `optionIds=${id}`).join("&")}`, {
    headers: API,
  });
}

// 관리자가 화면을 거치지 않고 직접 배달로 배송 완료까지 넘긴다 (화면 흐름은 앞 테스트에서 본다)
async function deliverDirectByApi(page: Page, orderId: number) {
  const detail = async () => {
    const response = await page.request.get(`/api/v1/admin/order/${orderId}`, { headers: API });
    return ((await response.json()) as { data: { version: number } }).data;
  };
  const ready = await page.request.post(`/api/v1/admin/order/${orderId}/ready`, {
    headers: API,
    data: { version: (await detail()).version, deliveryMethod: "DIRECT" },
  });
  expect(ready.ok()).toBe(true);
  const deliver = await page.request.post(`/api/v1/admin/order/${orderId}/deliver`, {
    headers: API,
    data: { version: (await detail()).version },
  });
  expect(deliver.ok()).toBe(true);
}

// 고객 반품·교환 신청. all 이면 그 품목의 신청할 수 있는 수량을 모두 고른다
async function applyClaim(
  page: Page,
  orderId: number,
  type: "반품" | "교환",
  key: ProductKey,
  reason: string,
  detail: string,
  all = false,
) {
  await page.goto(`/my/order/${orderId}`);
  await page.getByRole("link", { name: "반품·교환 신청" }).click();
  await page
    .getByRole("radiogroup", { name: "신청 종류" })
    .getByRole("radio", { name: type })
    .click();
  await page.getByRole("radiogroup", { name: "사유" }).getByRole("radio", { name: reason }).click();
  const check = page.getByRole("checkbox", { name: `${PRODUCTS[key].name} 고르기` });
  await check.check();
  if (all) {
    const plus = page
      .getByRole("listitem")
      .filter({ has: check })
      .getByRole("button", { name: "수량 더하기" });
    while (await plus.isEnabled()) await plus.click();
  }
  await page.getByRole("textbox", { name: "설명" }).fill(detail);
  await page.getByText("[필수] 위 내용을 확인했습니다.").click();
  await page.getByRole("button", { name: "신청하기" }).click();
  await expectToast(page, `${type}을 신청했습니다.`);
  await expect(page).toHaveURL(new RegExp(`/my/order/${orderId}$`));
}

// 결제 창: 포트원 스크립트를 바로 끝난 것으로 답하는 가짜로 바꿔 끼운다 (결제 확인은 백엔드 가짜 결제사가 한다)
async function stubPaymentWindow(page: Page) {
  await page.route("https://cdn.portone.io/v2/browser-sdk.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.PortOne = { requestPayment: async (o) => ({ paymentId: o.paymentId }) };",
    }),
  );
}

// 제품 이름으로 검색한 결과의 카드에서 [담기]를 누르고, 첫 옵션을 count 개 골라 담는다
async function addFromCard(page: Page, key: ProductKey, count: number | "max" = 1) {
  const product = PRODUCTS[key];
  await page.goto(`/search?keyword=${encodeURIComponent(product.name)}`);
  const card = page
    .getByRole("region", { name: "제품 목록" })
    .getByRole("listitem")
    // 이름 일부가 같은 다른 제품(중고 2단 작업대 등)이 있어 이름이 정확히 같은 카드를 집는다
    .filter({ has: page.getByText(product.name, { exact: true }) })
    .first();
  await card.getByRole("button", { name: "담기" }).click();
  const dialog = page.getByRole("dialog", { name: "상품 선택" });
  await expect(dialog.getByText("불러오는 중…")).toBeHidden();
  // 첫 옵션의 수량을 count 로 맞춘다 (옵션이 하나뿐이면 1개가 이미 골라져 있다)
  const plus = dialog.getByRole("button", { name: "더하기" }).first();
  const qty = dialog.getByLabel("수량", { exact: true }).first();
  if (count === "max") while (await plus.isEnabled()) await plus.click();
  else while (Number(await qty.innerText()) < count) await plus.click();
  await dialog.getByRole("button", { name: /장바구니 담기$/ }).click();
  await expect(page.getByText("장바구니에 상품을 담았습니다.")).toBeVisible();
}

// 장바구니 전체를 골라 주문서로 가서 결제한다. 주문 완료 화면에서 번호를 받는다
async function checkout(page: Page, method: "카드" | "계좌 입금"): Promise<PlacedOrder> {
  await page.goto("/cart");
  await page.getByRole("button", { name: /구매하기/ }).click();
  return pay(page, method);
}

// 주문서에서 결제 수단을 고르고 결제한다 (장바구니 주문·견적 주문 같음)
async function pay(page: Page, method: "카드" | "계좌 입금"): Promise<PlacedOrder> {
  await expect(page).toHaveURL(/\/order\/checkout/);
  // 장바구니 주문은 기본 배송지(본점), 견적 주문은 견적서의 설치 주소로 채워진다
  await expect(
    page.getByText("본점").first().or(page.getByText("견적서의 설치 주소로 채웠습니다.")),
  ).toBeVisible();
  await page
    .getByRole("radiogroup", { name: "결제 수단" })
    .getByRole("radio", { name: method })
    .click();
  await stubPaymentWindow(page);
  // 견적서에 주문제작품이 있으면 동의를 받는다
  const customAgreed = page.getByRole("checkbox", { name: /주문제작품의 취소·반품 제한/ });
  if (await customAgreed.isVisible()) {
    await page.getByRole("button", { name: /결제하기/ }).click();
    await expect(page.getByText("주문제작품 안내에 동의해 주세요.")).toBeVisible();
    await customAgreed.check();
  }
  await page.getByRole("button", { name: /결제하기/ }).click();
  await expect(page).toHaveURL(/\/order\/\d+\/complete$/);
  await expect(
    page.getByRole("heading", {
      name: method === "카드" ? "주문이 완료되었습니다" : "주문이 접수되었습니다",
    }),
  ).toBeVisible();
  const id = Number(/\/order\/(\d+)\/complete/.exec(page.url())?.[1]);
  const orderNo = (await lineValue(page, "주문 번호")).trim();
  expect(orderNo).toMatch(/^\d{8}-\d{4}$/);
  return { id, orderNo };
}

// 주문 완료 화면의 이름 줄 값
const lineValue = (page: Page, label: string) =>
  page.locator("dl > div").filter({ hasText: label }).locator("dd").innerText();

// 관리 주문 상세의 아래 고정 줄
const footer = (page: Page): Locator => page.locator("div.sticky").last();

test("고객이 배송지를 둘 저장하고 기본 배송지를 바꿨다가, 쓰지 않는 하나를 지운다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  // 초기화 없이 이 파일만 다시 돌릴 때를 위해 지난 실행의 배송지를 지운다
  const listed = await page.request.get("/api/v1/member/me/delivery-address", { headers: API });
  const { data } = (await listed.json()) as { data: { id: number }[] };
  for (const { id } of data) {
    await page.request.delete(`/api/v1/member/me/delivery-address/${id}`, { headers: API });
  }
  await page.goto("/my/address");
  await expect(page.getByRole("heading", { name: /배송지 관리/ })).toBeVisible();

  const register = async (label: string, address: PostcodeAddress, detail: string) => {
    await page.getByRole("button", { name: "배송지 등록" }).click();
    const dialog = page.getByRole("dialog", { name: "배송지 등록" });
    await dialog.getByRole("textbox", { name: "배송지 이름" }).fill(label);
    await dialog.getByRole("textbox", { name: "받는 사람" }).fill("김주방");
    await dialog.getByRole("textbox", { name: "휴대폰 번호" }).fill("01012345678");
    await stubPostcode(page, address);
    await dialog.getByRole("button", { name: "주소 검색" }).click();
    await expect(dialog.getByRole("textbox", { name: "주소", exact: true })).toHaveValue(
      address.roadAddress,
    );
    await dialog.getByRole("textbox", { name: "상세 주소" }).fill(detail);
    await dialog.getByRole("button", { name: "저장" }).click();
    await expectToast(page, "배송지를 등록했습니다.");
  };
  await register("본점", HOME, "1층");
  await register("창고", WAREHOUSE, "지하 1층");

  const row = (label: string) => page.getByRole("listitem").filter({ hasText: label });
  await row("창고").getByRole("button", { name: "기본 배송지로 설정" }).click();
  await expectToast(page, "기본 배송지를 바꿨습니다.");
  await expect(row("창고")).toContainText("기본");
  await row("본점").getByRole("button", { name: "기본 배송지로 설정" }).click();
  await expectToast(page, "기본 배송지를 바꿨습니다.");

  await row("창고").getByRole("button", { name: "삭제" }).click();
  const ask = page.getByRole("dialog", { name: "배송지를 삭제할까요?" });
  await ask.getByRole("button", { name: "삭제" }).click();
  await expectToast(page, "배송지를 삭제했습니다.");
  await expect(row("창고")).toHaveCount(0);
  await expect(row("본점")).toContainText("기본");
});

test("고객이 제품 카드의 [담기]로 신제품·재고품을 담고, 장바구니에서 수량을 바꿔 카드로 주문한다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "worktable", 1);
  await addFromCard(page, "showcase", 1);

  await page.goto("/cart");
  const worktable = page
    .locator("div.relative")
    .filter({ has: page.getByRole("link", { name: PRODUCTS.worktable.name }) });
  await worktable.getByRole("button", { name: "수량 더하기" }).click();
  await expect(worktable).toContainText("/ 2개");

  delivered = await checkout(page, "카드");
  expect(await lineValue(page, "결제 수단")).toBe("카드");
  // 주문한 품목은 장바구니에서 빠진다
  await page.goto("/cart");
  await expect(page.getByRole("link", { name: PRODUCTS.worktable.name })).toHaveCount(0);
});

test("고객이 계좌 입금으로 주문하면 입금 계좌·기한을 받고, 입금 전에 주문을 취소한다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "sink");
  byCustomer = await checkout(page, "계좌 입금");
  expect(await lineValue(page, "입금 계좌")).toContain("국민은행");
  expect(await lineValue(page, "입금 기한")).toMatch(/자정까지$/);

  await page.getByRole("link", { name: "주문 상세 보기" }).click();
  await expect(page).toHaveURL(new RegExp(`/my/order/${byCustomer.id}$`));
  await page.getByRole("button", { name: "주문 취소" }).click();
  const ask = page.getByRole("dialog", { name: "주문을 취소할까요?" });
  await expect(ask).toContainText(byCustomer.orderNo);
  await ask.getByRole("button", { name: "주문 취소" }).click();
  await expectToast(page, "주문을 취소했습니다.");
  await expect(page.getByText(/취소한 주문입니다/)).toBeVisible();
});

test("고객이 한 번 더 카드로 주문한다 (직원이 취소할 주문)", async ({ page }) => {
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "induction");
  byStaff = await checkout(page, "카드");
});

test("관리자가 결제 완료 주문을 택배로 배송 준비 완료 → 운송장 등록 → 배송 완료로 넘긴다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Forder");
  await expect(page.getByRole("heading", { name: "주문 관리" })).toBeVisible();
  await page.getByRole("link", { name: delivered.orderNo }).click();
  await expect(page.getByRole("heading", { name: `${delivered.orderNo} 주문` })).toBeVisible();

  await footer(page).getByRole("button", { name: "배송 준비 완료" }).click();
  const ready = page.getByRole("dialog", { name: "배송 준비 완료" });
  await ready.getByRole("button", { name: "택배" }).click();
  await ready.getByRole("button", { name: "배송 준비 완료" }).click();
  await expectToast(page, "배송 준비 완료로 바꿨습니다.");

  await footer(page).getByRole("button", { name: "운송장 등록" }).click();
  const tracking = page.getByRole("dialog", { name: "운송장 등록" });
  await tracking.getByRole("button", { name: "등록" }).click();
  await expect(tracking).toContainText("택배사를 골라 주세요.");
  await expect(tracking).toContainText("운송장 번호를 숫자로 입력해 주세요.");
  await pick(tracking, "택배사", "CJ대한통운");
  await tracking.getByRole("textbox", { name: "운송장 번호" }).fill("684912345678");
  await tracking.getByRole("button", { name: "등록" }).click();
  await expectToast(page, "운송장을 등록했습니다.");

  await footer(page).getByRole("button", { name: "배송 완료" }).click();
  const deliver = page.getByRole("dialog", { name: "배송 완료로 바꿀까요?" });
  await expect(deliver).toContainText("단순 변심 7일, 불량·파손·오배송 3개월입니다.");
  await deliver.getByRole("button", { name: "배송 완료" }).click();
  await expectToast(page, "배송 완료로 바꿨습니다.");
  await expect(page.getByRole("region", { name: "배송" })).toContainText("CJ대한통운 684912345678");
  await expect(page.getByRole("region", { name: "상태 기록" })).toContainText("배송 완료");
});

test("관리자가 다른 결제 완료 주문을 사유를 적어 취소하면 카드로 자동 환불된다", async ({
  page,
}) => {
  await login(page, `/login?redirect=${encodeURIComponent(`/admin/order/${byStaff.id}`)}`);
  await footer(page).getByRole("button", { name: "주문 취소" }).click();
  const ask = page.getByRole("dialog", { name: "주문을 취소할까요?" });
  await expect(ask).toContainText("카드 결제 취소로 자동 환불합니다.");
  await ask.getByRole("button", { name: "주문 취소" }).click();
  await expect(ask).toContainText("취소 사유를 입력해 주세요.");
  await ask.getByRole("textbox", { name: "취소 사유" }).fill("제조사 품절로 발주할 수 없습니다.");
  await ask.getByRole("button", { name: "주문 취소" }).click();
  await expectToast(page, "주문을 취소했습니다.");

  const payment = page.getByRole("region", { name: "주문·결제" });
  await expect(payment).toContainText("환불 완료");
  await expect(payment).toContainText("제조사 품절로 발주할 수 없습니다.");
  await expect(page.getByRole("heading", { name: `${byStaff.orderNo} 주문` })).toBeVisible();

  // 고객 주문 상세에도 취소 사유가 보인다
  await loginAsCustomer(page, `/my/order/${byStaff.id}`);
  await expect(page.getByText("취소 사유: 제조사 품절로 발주할 수 없습니다.")).toBeVisible();
});

test("고객이 배송 완료 주문의 쇼케이스는 반품, 작업대는 교환을 신청한다", async ({ page }) => {
  await loginAsCustomer(page);
  await applyClaim(
    page,
    delivered.id,
    "반품",
    "showcase",
    "단순 변심",
    "매장 자리가 좁아 들어가지 않습니다.",
  );
  await applyClaim(
    page,
    delivered.id,
    "교환",
    "worktable",
    "불량·파손",
    "상판 모서리가 찍혀서 왔습니다.",
  );
});

test("관리자가 반품은 승인하고, 교환은 사유를 적어 거절한다", async ({ page }) => {
  await login(page, "/login?redirect=%2Fadmin%2Forder-claim");
  await expect(page.getByRole("heading", { name: "반품·교환 관리" })).toBeVisible();
  const claimRow = (type: string) =>
    page.getByRole("row").filter({ hasText: delivered.orderNo }).filter({ hasText: type });

  await claimRow("반품").getByRole("button", { name: "상세조회" }).click();
  const returnModal = page.getByRole("dialog", { name: `${delivered.orderNo} 반품` });
  await expect(returnModal).toContainText(PRODUCTS.showcase.name);
  await returnModal.getByRole("button", { name: "도착일" }).click();
  await page.keyboard.press("Enter");
  await expectToast(page, "도착일을 저장했습니다.");
  await expect(returnModal.getByRole("row").filter({ hasText: "환불 기한" })).toContainText(
    /\d{4}-\d{2}-\d{2}/,
  );
  await returnModal.getByRole("button", { name: "승인" }).click();
  const approve = page.getByRole("dialog", { name: "반품을 승인할까요?" });
  await expect(approve).toContainText("카드 결제 취소로 자동 환불합니다.");
  await approve.getByRole("button", { name: "승인" }).click();
  await expectToast(page, "반품을 승인했습니다.");

  await claimRow("교환").getByRole("button", { name: "상세조회" }).click();
  const exchangeModal = page.getByRole("dialog", { name: `${delivered.orderNo} 교환` });
  await exchangeModal.getByRole("button", { name: "거절" }).click();
  const reject = page.getByRole("dialog", { name: "교환을 거절할까요?" });
  await reject.getByRole("button", { name: "거절" }).click();
  await expect(reject).toContainText("거절 사유를 입력해 주세요.");
  await reject
    .getByRole("textbox", { name: "거절 사유" })
    .fill("사진의 찍힘은 배송 뒤 사용 중 생긴 것으로 확인되었습니다.");
  await reject.getByRole("button", { name: "거절" }).click();
  await expectToast(page, "교환을 거절했습니다.");
  await expect(page.getByText("처리할 신청이 없습니다.")).toBeVisible();

  // 주문 상세에 반품 수량과 신청 결과가 남는다
  await page.goto(`/admin/order/${delivered.id}`);
  await expect(page.getByRole("region", { name: "주문 상품" })).toContainText("1개 반품");
  const claims = page.getByRole("region", { name: "반품·교환" });
  await expect(claims).toContainText("승인");
  await expect(claims).toContainText("거절");
});

test("고객이 반품 결과를 보고, 같은 주문을 [장바구니 담기]로 다시 담는다", async ({ page }) => {
  await loginAsCustomer(page, `/my/order/${delivered.id}`);
  await expect(
    page.getByText("사진의 찍힘은 배송 뒤 사용 중 생긴 것으로 확인되었습니다."),
  ).toBeVisible();
  await page.getByRole("button", { name: "장바구니 담기" }).click();
  await expect(
    page
      .getByText("장바구니에 상품을 담았습니다.")
      .or(page.getByRole("dialog", { name: "일부만 담음" })),
  ).toBeVisible();
});

test("고객이 견적 완료 견적의 [결제하기]로 견적 주문을 카드로 결제한다", async ({ page }) => {
  await loginAsCustomer(page);
  const response = await page.request.get("/api/v1/estimate?size=50", { headers: API });
  const { data } = (await response.json()) as {
    data: { content: { id: number; status: string }[] };
  };
  const quoted = data.content.find((estimate) => estimate.status === "QUOTED");
  expect(quoted, "견적 흐름이 남긴 견적 완료 견적").toBeDefined();

  await page.goto(`/support/estimate/${quoted!.id}`);
  await page.getByRole("link", { name: "결제하기" }).click();
  await expect(page.getByText("바꿀 내용은 담당자에게 연락해 주세요.")).toBeVisible();
  estimateOrder = await pay(page, "카드");

  // 견적 상세는 이제 [주문 보기]로 그 주문에 간다
  await page.goto(`/support/estimate/${quoted!.id}`);
  await page.getByRole("link", { name: "주문 보기" }).click();
  await expect(page).toHaveURL(new RegExp(`/my/order/${estimateOrder.id}$`));
});

test("관리자가 견적 주문에서 견적서를 옆 패널로 보고, 직접 배달로만 배송 준비 완료 → 배송 완료한다", async ({
  page,
}) => {
  await login(page, `/login?redirect=${encodeURIComponent(`/admin/order/${estimateOrder.id}`)}`);
  const payment = page.getByRole("region", { name: "주문·결제" });
  await expect(payment).toContainText("견적서");
  await payment.getByRole("button", { name: "견적서 조회" }).click();
  const panel = page.getByRole("dialog", { name: / 견적서$/ });
  await expect(panel.getByRole("region", { name: "품목" })).toBeVisible();
  await expect(panel.getByRole("region", { name: "현장 확인 정보" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await footer(page).getByRole("button", { name: "배송 준비 완료" }).click();
  const ready = page.getByRole("dialog", { name: "배송 준비 완료" });
  await expect(ready.getByRole("button", { name: "택배" })).toBeDisabled();
  await expect(ready).toContainText("견적 주문은 직접 배달합니다.");
  await ready.getByRole("button", { name: "배송 준비 완료" }).click();
  await expectToast(page, "배송 준비 완료로 바꿨습니다.");

  // 직접 배달은 운송장 없이 바로 배송 완료
  await expect(footer(page).getByRole("button", { name: "운송장 등록" })).toHaveCount(0);
  await footer(page).getByRole("button", { name: "배송 완료" }).click();
  await page
    .getByRole("dialog", { name: "배송 완료로 바꿀까요?" })
    .getByRole("button", { name: "배송 완료" })
    .click();
  await expectToast(page, "배송 완료로 바꿨습니다.");
  await expect(page.getByRole("region", { name: "배송" })).toContainText("직접 배달");
});

test("계좌 입금 주문에 입금이 되면 결제 완료가 되고, 관리자가 취소하면 환불 대기에서 이체 뒤 환불 완료한다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "sink");
  deposited = await checkout(page, "계좌 입금");

  // 고객이 입금한 것으로 만든다 (진짜는 포트원 웹훅이 알린다)
  await login(page, `/login?redirect=${encodeURIComponent(`/admin/order/${deposited.id}`)}`);
  const paid = await page.request.post(`/api/v1/admin/order/${deposited.id}/fake-deposit`, {
    headers: API,
  });
  expect(paid.status(), "백엔드를 E2E_FAKE_PAYMENT=true 로 켰는지").toBe(204);
  await page.reload();
  await expect(page.getByText("결제 완료").first()).toBeVisible();

  await footer(page).getByRole("button", { name: "주문 취소" }).click();
  const ask = page.getByRole("dialog", { name: "주문을 취소할까요?" });
  await expect(ask).toContainText("[환불 대기]에 올라갑니다.");
  await ask.getByRole("textbox", { name: "취소 사유" }).fill("고객 요청으로 취소합니다.");
  await ask.getByRole("button", { name: "주문 취소" }).click();
  await expect(ask).toContainText("은행을 골라 주세요.");
  await pick(ask, "은행", "국민은행");
  await ask.getByRole("textbox", { name: "계좌 번호" }).fill("12345678901234");
  await ask.getByRole("button", { name: "주문 취소" }).click();
  await expectToast(page, "주문을 취소했습니다.");
  await expect(page.getByRole("region", { name: "주문·결제" })).toContainText("환불 대기");

  await page.goto("/admin/order?tab=refund");
  const row = page.getByRole("row").filter({ hasText: deposited.orderNo });
  await expect(row).toContainText("국민은행 12345678901234");
  await row.getByRole("checkbox", { name: `${deposited.orderNo} 고르기` }).check();
  await page.getByRole("button", { name: /^선택 환불 완료/ }).click();
  const confirm = page.getByRole("dialog", { name: "환불 완료로 바꿀까요?" });
  await expect(confirm).toContainText("저장해 둔 환불 계좌는 지워집니다.");
  await confirm.getByRole("button", { name: "환불 완료" }).click();
  await expectToast(page, /건을 환불 완료했습니다\.$/);
  await expect(row).toHaveCount(0);

  await page.goto(`/admin/order/${deposited.id}`);
  await expect(page.getByRole("region", { name: "주문·결제" })).toContainText("환불 완료");
});

test("계좌 입금 주문이 입금 기한을 넘기면 저절로 취소되고, 사유는 미입금 자동 취소다", async ({
  page,
}) => {
  test.setTimeout(3 * 60_000);
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "induction");
  unpaid = await checkout(page, "계좌 입금");

  runSql(`UPDATE sales_order SET pay_due_at = NOW() - INTERVAL 1 MINUTE WHERE id = ${unpaid.id};`);
  // 정리 작업은 1분마다 돈다
  await expect
    .poll(
      async () => {
        const response = await page.request.get(`/api/v1/order/${unpaid.id}`, { headers: API });
        return ((await response.json()) as { data: { status: string } }).data.status;
      },
      { timeout: 120_000, intervals: [5_000] },
    )
    .toBe("CANCELED");

  await page.goto(`/my/order/${unpaid.id}`);
  await expect(page.getByText("취소 사유: 미입금 자동 취소")).toBeVisible();

  await login(page, `/login?redirect=${encodeURIComponent(`/admin/order/${unpaid.id}`)}`);
  const payment = page.getByRole("region", { name: "주문·결제" });
  await expect(payment).toContainText("미입금 자동 취소");
  await expect(payment.getByRole("row").filter({ hasText: "취소한 사람" })).not.toContainText(
    "고객",
  );
});

test("고객이 작업대를 다시 교환 신청하면 관리자가 승인한다", async ({ page }) => {
  await loginAsCustomer(page);
  await applyClaim(
    page,
    delivered.id,
    "교환",
    "worktable",
    "불량·파손",
    "다리 수평 조절 발이 빠져 있습니다.",
  );

  await login(page, "/login?redirect=%2Fadmin%2Forder-claim");
  const row = page
    .getByRole("row")
    .filter({ hasText: delivered.orderNo })
    .filter({ hasText: "교환" });
  await row.getByRole("button", { name: "상세조회" }).click();
  const modal = page.getByRole("dialog", { name: `${delivered.orderNo} 교환` });
  await expect(modal.getByRole("button", { name: "승인" })).toBeEnabled();
  await modal.getByRole("button", { name: "승인" }).click();
  const approve = page.getByRole("dialog", { name: "교환을 승인할까요?" });
  await expect(approve).toContainText("같은 상품을 고객에게 새로 보내 주세요.");
  await approve.getByRole("button", { name: "승인" }).click();
  await expectToast(page, "교환을 승인했습니다.");
});

test("재고품을 남은 수량 모두 사서 교환을 신청하면, 남은 수량이 모자라 관리자는 승인할 수 없고 거절한다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  await clearCart(page);
  await addFromCard(page, "warmer", "max");
  allStock = await checkout(page, "카드");

  await login(page, "/login?redirect=%2Fadmin%2Forder");
  await deliverDirectByApi(page, allStock.id);

  await loginAsCustomer(page);
  await applyClaim(page, allStock.id, "교환", "warmer", "불량·파손", "문이 닫히지 않습니다.", true);

  await login(page, "/login?redirect=%2Fadmin%2Forder-claim");
  const row = page.getByRole("row").filter({ hasText: allStock.orderNo });
  await row.getByRole("button", { name: "상세조회" }).click();
  const modal = page.getByRole("dialog", { name: `${allStock.orderNo} 교환` });
  await expect(modal).toContainText("남은 0");
  await expect(modal).toContainText("남은 수량이 모자라 교환을 승인할 수 없습니다.");
  await expect(modal.getByRole("button", { name: "승인" })).toBeDisabled();
  await modal.getByRole("button", { name: "거절" }).click();
  const reject = page.getByRole("dialog", { name: "교환을 거절할까요?" });
  await reject
    .getByRole("textbox", { name: "거절 사유" })
    .fill("교환할 재고가 없어 반품으로 안내드렸습니다.");
  await reject.getByRole("button", { name: "거절" }).click();
  await expectToast(page, "교환을 거절했습니다.");
});
