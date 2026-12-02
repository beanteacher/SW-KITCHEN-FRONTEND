import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { PRODUCTS } from "./data/catalog";
import {
  BAKERY_REMODEL,
  BBQ_OPEN,
  CUSTOM_ITEMS,
  type EstimateRequestSeed,
  SECOND_STAFF,
} from "./data/estimates";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import { daysLater, pickDate, stubPostcode } from "./helpers/forms";
import { expectToast, pick } from "./helpers/productAdmin";
import { ensureStaff } from "./helpers/staff";

// 견적 흐름: 카카오로 가입한 고객이 매장 견적을 요청하고, 담당자가 배정·견적서 작성·견적 완료를 하면 고객이 견적서를 받는다.
// 재고품은 견적 완료 때 잡히고(제품 수정의 잡아 둔 견적 패널), 고친 견적서는 다시 완료해야 고객에게 보인다.
// 두 번째 매장은 관리자가 담당자를 바꾸고 고객이 취소한다. 제품 흐름(scenario-1)이 등록한 재고품을 쓴다. 만든 데이터는 남긴다
test.describe.configure({ mode: "serial" });

let bbqId: number;
let bakeryId: number;
let griddleCode: string;
let quotedTotal: string;
let revisedTotal: string;

// 고객이 견적 요청 화면을 처음부터 채워 보낸다. 접수 완료 화면에서 견적 번호를 돌려준다
async function requestEstimate(page: Page, seed: EstimateRequestSeed) {
  await page.goto("/support/estimate");
  await page.locator('a[href="/support/estimate/new"]').first().click();
  await expect(page.getByRole("heading", { name: "견적 요청", level: 1 })).toBeVisible();

  await page
    .getByRole("radiogroup", { name: "업종" })
    .getByRole("radio", { name: seed.businessType })
    .click();
  await page
    .getByRole("radiogroup", { name: "가게 상태" })
    .getByRole("radio", { name: new RegExp(`^${seed.storeState}`) })
    .click();
  await page.getByRole("textbox", { name: "가게 이름" }).fill(seed.storeName);
  await pickDate(page, "오픈 예정일", daysLater(seed.openInDays));
  await page.getByRole("textbox", { name: "주요 메뉴" }).fill(seed.mainMenu);

  await stubPostcode(page, seed.address);
  await page.getByRole("button", { name: "주소 검색" }).click();
  await expect(page.getByRole("textbox", { name: "주소", exact: true })).toHaveValue(
    seed.address.roadAddress,
  );
  await page.getByRole("textbox", { name: "상세 주소" }).fill(seed.addressDetail);
  await page
    .getByRole("radiogroup", { name: "지상·지하" })
    .getByRole("radio", { name: seed.floor.level })
    .click();
  await page
    .getByRole("textbox", { name: `${seed.floor.level} 층수` })
    .fill(String(seed.floor.number));
  await page
    .getByRole("radiogroup", { name: "엘리베이터" })
    .getByRole("radio", { name: seed.elevator })
    .click();
  if (seed.demolition) await page.getByRole("checkbox", { name: "기존 설비 철거 필요" }).check();

  await page.getByRole("textbox", { name: "매장 평수" }).fill(seed.storeArea);
  await page.getByRole("textbox", { name: "주방 평수" }).fill(seed.kitchenArea);
  await page
    .getByRole("radiogroup", { name: "가스" })
    .getByRole("radio", { name: seed.gas })
    .click();
  await page
    .getByRole("radiogroup", { name: "전기" })
    .getByRole("radio", { name: seed.power })
    .click();
  await page.getByRole("textbox", { name: "요구사항" }).fill(seed.requirement);
  for (const file of seed.files) {
    await page.locator('[data-field="files"] input[type=file]').setInputFiles({
      name: file.name,
      mimeType: "image/png",
      buffer: readFileSync(resolve(`e2e/assets/${file.asset}.png`)),
    });
    await expect(page.getByRole("button", { name: `${file.name} 빼기` })).toBeVisible();
  }
  await page.getByRole("textbox", { name: "연락 가능한 시간" }).fill(seed.contactTime);
  await page.getByRole("checkbox", { name: /주문제작품이 포함되면/ }).check();

  await page.getByRole("button", { name: "견적 요청", exact: true }).click();
  await expect(page.getByRole("heading", { name: "견적 요청이 접수되었습니다" })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("paragraph").filter({ hasText: seed.storeName }),
  ).toBeVisible();
  await page.getByRole("link", { name: "견적 상세 보기" }).click();
  await expect(page).toHaveURL(/\/support\/estimate\/\d+$/);
  return Number(/\/support\/estimate\/(\d+)$/.exec(page.url())![1]);
}

// 관리자가 견적 요청 목록에서 그 매장의 요청서를 열어 [담당 배정]
async function assignToMe(page: Page, storeName: string, estimateId: number) {
  await page.goto("/admin/estimate/request");
  // 같은 가게 이름이 지난 실행에도 남아 있을 수 있다. 줄에 견적 번호가 없어 최근 요청순으로 바꾼 뒤 맨 위 줄을 고른다
  // 정렬을 바꾸는 순간 잠깐 예전 목록과 새 목록이 같이 보인다. 보이는 줄의 요청일이 최근순이 된 뒤에 고른다
  await pick(page, "정렬", "최근 요청순");
  await expect
    .poll(async () => {
      const times = (await page.getByRole("row").allInnerTexts())
        .map((text) => /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.exec(text)?.[0])
        .filter((time): time is string => Boolean(time));
      return times.every((time, index) => index === 0 || times[index - 1] >= time);
    })
    .toBe(true);
  const row = page.getByRole("row").filter({ hasText: storeName }).first();
  await row.getByRole("button", { name: "상세조회" }).click();

  const sheet = page.getByRole("dialog", { name: `${storeName} 요청서` });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "담당 배정" }).click();
  await expectToast(page, `${storeName} 견적을 내 담당으로 배정했습니다.`);
  await expect(sheet.getByText("고객에게 연락해 현장을 확인해 주세요.")).toBeVisible();
  await expect(sheet.getByRole("link", { name: "견적서 작성" })).toHaveAttribute(
    "href",
    `/admin/estimate/${estimateId}`,
  );
}

// 견적서 작성 화면 [제품에서 추가] 패널에서 모델명으로 찾아 가장 최근에 등록한 상품 코드를 넣는다
async function addFromCatalog(page: Page, modelName: string) {
  const panel = page.getByRole("dialog", { name: "제품에서 추가" });
  const keyword = panel.getByRole("textbox", { name: "검색어" });
  await keyword.fill(modelName);
  await keyword.press("Enter");
  const row = panel.getByRole("row").filter({ hasText: modelName }).first();
  await row.getByRole("button", { name: "추가", exact: true }).click();
  await expectToast(page, "품목에 추가했습니다.");
  await expect(row.getByRole("button", { name: "추가됨" })).toBeDisabled();
}

const itemRow = (page: Page, name: string) =>
  page.getByRole("region", { name: "품목" }).getByRole("row").filter({ hasText: name });

// 품목 표 맨 아래 합계 칸의 금액
const adminTotal = async (page: Page) =>
  (
    await page
      .getByRole("region", { name: "품목" })
      .getByRole("row")
      .filter({ hasText: /^합계/ })
      .getByRole("cell")
      .nth(1)
      .innerText()
  ).trim();

// 고객 견적 상세의 견적서 구역
const customerSheet = (page: Page) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "견적서", exact: true }) });

test("고객이 고깃집 신규 창업 견적을 요청하고, 배정 전에는 요청서를 고칠 수 있다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  bbqId = await requestEstimate(page, BBQ_OPEN);

  await expect(page.getByRole("heading", { level: 1, name: BBQ_OPEN.storeName })).toBeVisible();
  await expect(page.getByText("담당자 배정을 기다리고 있습니다")).toBeVisible();

  // 현장 사정이 바뀌어 요청 사항을 덧붙인다
  await page.getByRole("link", { name: "요청서 수정" }).click();
  const requirement = page.getByRole("textbox", { name: "요구사항" });
  await expect(requirement).toHaveValue(BBQ_OPEN.requirement);
  await requirement.fill(`${BBQ_OPEN.requirement}\n환기 때문에 후드는 스테인리스 304로 원합니다.`);
  await page.getByRole("button", { name: "저장" }).click();
  await expectToast(page, "요청서를 수정했습니다.");
  await expect(page).toHaveURL(new RegExp(`/support/estimate/${bbqId}$`));
  await expect(page.getByText("스테인리스 304로 원합니다.")).toBeVisible();

  // 견적 문의 목록 맨 위에 보인다
  await page.getByRole("link", { name: "목록으로" }).click();
  await expect(page.locator(`a[href="/support/estimate/${bbqId}"]`)).toContainText(
    BBQ_OPEN.storeName,
  );
});

test("관리자가 견적 요청에서 요청서를 보고 담당 배정하면, 고객은 더 이상 요청서를 고칠 수 없다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Festimate%2Frequest");
  await assignToMe(page, BBQ_OPEN.storeName, bbqId);

  await loginAsCustomer(page, `/support/estimate/${bbqId}`);
  await expect(page.getByText("담당자가 견적서를 작성하고 있습니다")).toBeVisible();
  await expect(page.getByRole("link", { name: "요청서 수정" })).toHaveCount(0);
});

test("담당자가 현장 확인 값을 고치고 재고품·신제품·주문제작 품목을 넣어 견적을 완료한다", async ({
  page,
}) => {
  await login(page, `/login?redirect=${encodeURIComponent(`/admin/estimate/${bbqId}`)}`);
  await expect(
    page.getByRole("heading", { name: `${BBQ_OPEN.storeName} 견적서 작성` }),
  ).toBeVisible();

  // 현장에 가 보니 주방이 13평이었다. 납품은 오픈 2주 전
  await page.getByRole("textbox", { name: "주방 평수" }).fill("13");
  await pickDate(page, "납품 예정일", daysLater(BBQ_OPEN.openInDays - 14));

  await page.getByRole("button", { name: "+ 제품에서 추가" }).click();
  const griddle = PRODUCTS.griddle.options[1].modelName!;
  const fridge = PRODUCTS.fridge.options[0].modelName!;
  const sink = PRODUCTS.sink.options[0].modelName!;
  for (const model of [griddle, fridge, sink]) await addFromCatalog(page, model);
  await page.keyboard.press("Escape");

  for (const item of CUSTOM_ITEMS) {
    await page.getByRole("button", { name: "+ 직접 입력 (주문제작)" }).click();
    const dialog = page.getByRole("dialog", { name: "직접 입력 (주문제작)" });
    await dialog.getByRole("textbox", { name: "품명" }).fill(item.itemName);
    await dialog.getByRole("textbox", { name: "규격" }).fill(item.spec);
    await dialog.getByRole("textbox", { name: "수량" }).fill(item.quantity);
    await dialog.getByRole("textbox", { name: "단가" }).fill(item.unitPrice);
    await dialog.getByRole("button", { name: "추가" }).click();
    await expectToast(page, "주문제작 품목을 추가했습니다.");
  }

  // 초벌용 그리들은 두 대
  const griddleRow = itemRow(page, PRODUCTS.griddle.name);
  await griddleRow.getByRole("textbox", { name: /번 수량$/ }).fill("2");
  griddleCode = (await griddleRow.locator("small").innerText()).trim();
  await expect(page.getByRole("region", { name: "품목" })).toContainText("5줄");

  await page
    .getByRole("textbox", { name: "담당자 의견" })
    .fill(
      "후드·덕트는 현장 실측 후 제작합니다. 그리들은 초벌용으로 두 대 잡았습니다.\n납품 일정은 인테리어 마감 일정에 맞춰 다시 연락드리겠습니다.",
    );

  quotedTotal = await adminTotal(page);
  await page.getByRole("button", { name: "견적 완료", exact: true }).click();
  await expectToast(page, "견적을 완료했습니다.");
  await expect(page.getByRole("button", { name: "다시 견적 완료" })).toBeVisible();
});

test("고객이 견적 상세와 인쇄 화면에서 견적서를 받는다", async ({ page }) => {
  await loginAsCustomer(page, "/support/estimate");
  await page.locator(`a[href="/support/estimate/${bbqId}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/support/estimate/${bbqId}$`));

  const sheet = customerSheet(page);
  await expect(sheet).toContainText(PRODUCTS.griddle.name);
  await expect(sheet).toContainText(PRODUCTS.sink.name);
  await expect(sheet).toContainText(`${CUSTOM_ITEMS[0].itemName}`);
  await expect(sheet).toContainText("(주문제작)");
  await expect(sheet).toContainText(quotedTotal);
  await expect(page.getByRole("button", { name: "이 견적서로 주문" })).toBeDisabled();

  await page.getByRole("link", { name: "인쇄" }).click();
  await expect(page).toHaveURL(new RegExp(`/support/estimate/${bbqId}/print$`));
  await expect(page.getByText(BBQ_OPEN.storeName).first()).toBeVisible();
  await expect(page.getByText(quotedTotal).first()).toBeVisible();
});

test("재고를 잡아 둔 수량보다 줄이려 하면 막히고, 잡아 둔 견적 패널에서 그 견적서로 간다", async ({
  page,
}) => {
  await login(
    page,
    `/login?redirect=${encodeURIComponent(`/admin/product?keyword=${griddleCode}`)}`,
  );
  // 그 옵션 줄: 재고 3 · 예약 2 · 판매 가능 1. 제품명 링크는 제품의 첫 옵션 줄에만 있다
  const optionRow = page.getByRole("row").filter({ hasText: griddleCode });
  await expect(optionRow.getByRole("cell")).toHaveText([
    griddleCode,
    "HS-EG1200",
    "1200*600*300",
    "1,035,000원",
    "3",
    "2",
    "1",
  ]);
  await page.getByRole("link", { name: PRODUCTS.griddle.name }).click();
  await expect(page.getByRole("heading", { name: "제품 수정" })).toBeVisible();

  // 그리들 한 대가 매장 진열 중 찍혀서 재고를 1로 줄이려 한다
  await page.getByRole("textbox", { name: "2번 재고" }).fill("1");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await page.getByRole("button", { name: "잡아 둔 견적 보기" }).click();

  const panel = page.getByRole("dialog", {
    name: `${PRODUCTS.griddle.name} ${griddleCode} 잡아 둔 견적`,
  });
  const mine = panel.getByRole("row").filter({ hasText: BBQ_OPEN.storeName });
  await expect(mine).toContainText("(나)");
  await expect(mine).toContainText("2");
  await mine.getByRole("link", { name: "견적 수정" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/estimate/${bbqId}$`));
});

test("고객과 통화해 그리들을 한 대로 줄여 다시 견적 완료하면 고객 견적서도 바뀐다", async ({
  page,
}) => {
  await login(page, `/login?redirect=${encodeURIComponent(`/admin/estimate/${bbqId}`)}`);
  await expect(
    page.getByText("고친 내용은 [다시 견적 완료]를 눌러야 고객에게 보입니다."),
  ).toBeVisible();
  const griddleRow = itemRow(page, PRODUCTS.griddle.name);
  await griddleRow.getByRole("textbox", { name: /번 수량$/ }).fill("1");
  revisedTotal = await adminTotal(page);
  expect(revisedTotal).not.toBe(quotedTotal);
  await page.getByRole("button", { name: "다시 견적 완료" }).click();
  await expectToast(page, "견적을 다시 완료했습니다.");

  // 견적서 목록 [견적 완료] 탭에 있고 [수정]으로 다시 열 수 있다
  await page.goto("/admin/estimate");
  const listed = page.getByRole("row").filter({ hasText: BBQ_OPEN.storeName }).first();
  await expect(listed.getByRole("link", { name: "수정" })).toBeVisible();

  await loginAsCustomer(page, `/support/estimate/${bbqId}`);
  const sheet = customerSheet(page);
  await expect(sheet).toContainText(revisedTotal);
  await expect(sheet).not.toContainText(quotedTotal);
});

test("두 번째 매장: 고객이 리모델링 견적을 요청하고, 관리자가 다른 직원으로 담당자를 변경한다", async ({
  page,
}) => {
  await loginAsCustomer(page);
  bakeryId = await requestEstimate(page, BAKERY_REMODEL);

  await login(page, "/login?redirect=%2Fadmin%2Fstaff");
  await ensureStaff(page, SECOND_STAFF);
  await assignToMe(page, BAKERY_REMODEL.storeName, bakeryId);

  await page.goto("/admin/estimate/all");
  await expect(page.getByRole("heading", { name: "전체 견적" })).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: BAKERY_REMODEL.storeName }).first();
  await row.getByRole("button", { name: "담당자 변경" }).click();
  const dialog = page.getByRole("dialog", { name: "담당자 변경" });
  await pick(dialog, "새 담당자", `${SECOND_STAFF.name} (${SECOND_STAFF.userId})`);
  await dialog.getByRole("button", { name: "변경", exact: true }).click();
  await expectToast(page, `담당자를 ${SECOND_STAFF.name}으로 변경했습니다.`);
  await expect(row).toContainText(SECOND_STAFF.name);
});

test("두 번째 매장: 고객이 견적을 취소하면 관리자 전체 견적에도 취소로 보인다", async ({
  page,
}) => {
  await loginAsCustomer(page, `/support/estimate/${bakeryId}`);
  await page.getByRole("button", { name: "견적 취소" }).click();
  const ask = page.getByRole("dialog", { name: "견적을 취소할까요?" });
  await expect(ask).toContainText(BAKERY_REMODEL.storeName);
  await ask.getByRole("button", { name: "견적 취소" }).click();
  await expectToast(page, "견적을 취소했습니다.");
  await expect(page.getByText("취소한 견적입니다").first()).toBeVisible();

  await login(page, "/login?redirect=%2Fadmin%2Festimate%2Fall");
  const row = page.getByRole("row").filter({ hasText: BAKERY_REMODEL.storeName }).first();
  await expect(row).toContainText("취소");
  await expect(row.getByRole("link", { name: "조회" })).toBeVisible();
});
