import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { PRODUCTS } from "./data/catalog";
import { CUSTOM_ITEMS, type EstimateRequestSeed, SECOND_STAFF, STORES } from "./data/estimates";
import { expect, login, loginAsCustomer, test } from "./fixtures";
import { openAdminGroup } from "./helpers/adminMenu";
import { daysLater, pickDate, stubPostcode } from "./helpers/forms";
import { expectToast, pick } from "./helpers/productAdmin";
import { ensureStaff } from "./helpers/staff";

// 견적 흐름: 카카오로 가입한 고객이 매장 10곳의 견적을 요청하고, 관리자가 배정·견적서 작성·견적 완료·담당자 변경·취소를 한다.
// 가게마다 업종·지역·평수·요청 사항·현장 사진이 다르다. 시작할 때 데이터를 비우므로 실행마다 같은 10곳이다.
// 재고품은 견적 완료 때 잡히고(제품 수정의 잡아 둔 견적 패널), 고친 견적서는 다시 완료해야 고객에게 보인다.
// 제품 흐름(scenario-1)이 등록한 제품을 쓴다. 만든 데이터는 남긴다
test.describe.configure({ mode: "serial" });

// 이번 실행의 가게 10곳(차례대로 아래 역할)과 그 견적 번호
const stores = STORES;
const idOf = new Map<string, number>();
const MAIN = 0; // 재고품까지 넣어 견적 완료 → 고쳐서 다시 완료
const ASSIGNED = 1; // 배정 뒤 다른 직원으로 담당자 변경
const QUOTED = 2; // 신제품·주문제작만으로 견적 완료
const IN_PROGRESS = 3; // 작성하다 관리자가 취소
const CANCELED_BY_CUSTOMER = 4; // 배정 전 고객이 취소
const WAITING = [5, 6, 7, 8, 9]; // 배정을 기다린다
const store = (index: number) => stores[index];
const idFor = (index: number) => idOf.get(store(index).storeName);

let gasRangeCode: string;
let quotedTotal: string;
let revisedTotal: string;
let rerequestedId: number;

// 고객이 견적 요청 화면을 처음부터 채워 보낸다. 접수 완료 화면에서 견적 번호를 받아 둔다
async function requestEstimate(page: Page, seed: EstimateRequestSeed) {
  await page.goto("/support/estimate");
  await page.locator('a[href="/support/estimate/new"]').first().click();
  await expect(page.getByRole("heading", { name: "견적 요청", level: 1 })).toBeVisible();

  const radio = (group: string, name: string | RegExp) =>
    page.getByRole("radiogroup", { name: group }).getByRole("radio", { name });
  await radio("업종", seed.businessType).click();
  await radio("가게 상태", new RegExp(`^${seed.storeState}`)).click();
  await page.getByRole("textbox", { name: "가게 이름" }).fill(seed.storeName);
  await pickDate(page, "오픈 예정일", daysLater(seed.openInDays));
  await page.getByRole("textbox", { name: "주요 메뉴" }).fill(seed.mainMenu);

  await stubPostcode(page, seed.address);
  await page.getByRole("button", { name: "주소 검색" }).click();
  await expect(page.getByRole("textbox", { name: "주소", exact: true })).toHaveValue(
    seed.address.roadAddress,
  );
  await page.getByRole("textbox", { name: "상세 주소" }).fill(seed.addressDetail);
  await radio("지상·지하", seed.floor.level).click();
  await page
    .getByRole("textbox", { name: `${seed.floor.level} 층수` })
    .fill(String(seed.floor.number));
  await radio("엘리베이터", seed.elevator).click();
  if (seed.demolition) await page.getByRole("checkbox", { name: "기존 설비 철거 필요" }).check();

  await page.getByRole("textbox", { name: "매장 평수" }).fill(seed.storeArea);
  await page.getByRole("textbox", { name: "주방 평수" }).fill(seed.kitchenArea);
  await radio("가스", seed.gas).click();
  await radio("전기", seed.power).click();
  await page.getByRole("textbox", { name: "요구사항" }).fill(seed.requirement);
  // 가게마다 찍어 둔 현장 사진을 붙인다 (pnpm e2e:photos 로 받은 것)
  const name = `${seed.storeName} 현장.jpg`;
  await page.locator('[data-field="files"] input[type=file]').setInputFiles({
    name,
    mimeType: "image/jpeg",
    buffer: readFileSync(resolve(`e2e/assets/photos/sites/${STORES.indexOf(seed)}.jpg`)),
  });
  await expect(page.getByRole("button", { name: `${name} 빼기` })).toBeVisible();
  await page.getByRole("textbox", { name: "연락 가능한 시간" }).fill(seed.contactTime);
  await page.getByRole("checkbox", { name: /주문제작품이 포함되면/ }).check();

  await page.getByRole("button", { name: "견적 요청", exact: true }).click();
  await expect(page.getByRole("heading", { name: "견적 요청이 접수되었습니다" })).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("paragraph").filter({ hasText: seed.storeName }),
  ).toBeVisible();
  await page.getByRole("link", { name: "견적 상세 보기" }).click();
  await expect(page).toHaveURL(/\/support\/estimate\/\d+$/);
  const id = Number(/\/support\/estimate\/(\d+)$/.exec(page.url())![1]);
  idOf.set(seed.storeName, id);
  return id;
}

// 관리자가 견적 요청 목록에서 그 매장을 찾아 요청서를 열고 [담당 배정]
async function assignToMe(page: Page, seed: EstimateRequestSeed) {
  await page.goto("/admin/estimate/request");
  const keyword = page.getByRole("textbox", { name: "검색어" });
  await keyword.fill(seed.storeName);
  await keyword.press("Enter");
  // 같은 가게 이름이 지난 실행에 남아 있을 수 있어 최근 요청순으로 바꾼 뒤 맨 위 줄을 고른다.
  // 정렬을 바꾸는 순간 잠깐 예전 목록과 새 목록이 같이 보여, 보이는 줄의 요청일이 최근순이 된 뒤에 고른다
  await pick(page, "정렬", "최근 요청순");
  await expect
    .poll(async () => {
      const times = (await page.getByRole("row").allInnerTexts())
        .map((text) => /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.exec(text)?.[0])
        .filter((time): time is string => Boolean(time));
      return times.length > 0 && times.every((time, i) => i === 0 || times[i - 1] >= time);
    })
    .toBe(true);
  await page
    .getByRole("row")
    .filter({ hasText: seed.storeName })
    .first()
    .getByRole("button", { name: "상세조회" })
    .click();

  const sheet = page.getByRole("dialog", { name: `${seed.storeName} 요청서` });
  await expect(sheet).toContainText(seed.mainMenu);
  await sheet.getByRole("button", { name: "담당 배정" }).click();
  await expectToast(page, `${seed.storeName} 견적을 내 담당으로 배정했습니다.`);
  const write = sheet.getByRole("link", { name: "견적서 작성" });
  await expect(write).toHaveAttribute("href", `/admin/estimate/${idOf.get(seed.storeName)}`);
  if (seed.storeName === store(MAIN).storeName) {
    await write.click();
    await expect(
      page.getByRole("heading", { name: `${seed.storeName} 견적서 작성` }),
    ).toBeVisible();
    await openAdminGroup(page, "견적");
    await page
      .getByRole("navigation", { name: "관리 메뉴" })
      .getByRole("link", { name: /^견적 요청/ })
      .click();
    await expect(page.getByRole("heading", { name: "견적 요청", exact: true })).toBeVisible();
    await expect(sheet).toHaveCount(0);
    return;
  }
  await page.keyboard.press("Escape");
}

// 견적서 작성 화면 [제품에서 추가] 패널에서 모델명으로 찾아 넣는다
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

async function addCustomItem(page: Page, item: (typeof CUSTOM_ITEMS)[number]) {
  await page.getByRole("button", { name: "+ 직접 입력 (주문제작)" }).click();
  const dialog = page.getByRole("dialog", { name: "직접 입력 (주문제작)" });
  await dialog.getByRole("textbox", { name: "품명" }).fill(item.itemName);
  await dialog.getByRole("textbox", { name: "규격" }).fill(item.spec);
  await dialog.getByRole("textbox", { name: "수량" }).fill(item.quantity);
  await dialog.getByRole("textbox", { name: "단가" }).fill(item.unitPrice);
  await dialog.getByRole("button", { name: "추가" }).click();
  await expectToast(page, "주문제작 품목을 추가했습니다.");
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

// 관리 목록의 한 줄을 견적 번호로 집는다 (그 견적의 [수정]·[조회] 링크가 있는 줄). 가게 이름은 겹칠 수 있다
const adminRow = (page: Page, id: number | undefined) =>
  page.getByRole("row").filter({ has: page.locator(`a[href="/admin/estimate/${id}"]`) });

const writeLogin = (index: number) =>
  `/login?redirect=${encodeURIComponent(`/admin/estimate/${idFor(index)}`)}`;

test("고객이 첫 가게의 견적을 요청하고, 배정 전에는 요청서를 고칠 수 있다", async ({ page }) => {
  await loginAsCustomer(page);
  const seed = store(MAIN);
  const id = await requestEstimate(page, seed);
  await expect(page.getByRole("heading", { level: 1, name: seed.storeName })).toBeVisible();
  await expect(page.getByText("담당자 배정을 기다리고 있습니다")).toBeVisible();

  // 현장 사정이 바뀌어 요청 사항을 덧붙인다
  await page.getByRole("link", { name: "요청서 수정" }).click();
  const requirement = page.getByRole("textbox", { name: "요구사항" });
  await expect(requirement).toHaveValue(seed.requirement);
  await requirement.fill(`${seed.requirement}\n주말에도 현장 확인 가능합니다.`);
  await page.getByRole("button", { name: "저장" }).click();
  await expectToast(page, "요청서를 수정했습니다.");
  await expect(page).toHaveURL(new RegExp(`/support/estimate/${id}$`));
  await expect(page.getByText("주말에도 현장 확인 가능합니다.")).toBeVisible();
});

test("고객이 나머지 가게 9곳의 견적도 요청하면 견적 문의 목록에 모두 보인다", async ({ page }) => {
  test.setTimeout(4 * 60_000);
  await loginAsCustomer(page);
  for (const seed of stores.slice(1)) await requestEstimate(page, seed);

  await page.goto("/support/estimate");
  for (const seed of stores) {
    const link = page.locator(`a[href="/support/estimate/${idOf.get(seed.storeName)}"]`);
    await expect(link).toContainText(seed.storeName);
    await expect(link).toContainText(seed.address.sido);
  }
});

test("배정을 기다리는 가게 5곳 가운데 2곳만 요청서를 고친다", async ({ page }) => {
  await loginAsCustomer(page);
  const edits: [number, string, string][] = [
    [WAITING[0], "연락 가능한 시간", "평일 오전 10시~12시 (사장님 직접 통화)"],
    [WAITING[1], "매장 평수", String(Number(store(WAITING[1]).storeArea) + 5)],
  ];
  for (const [index, label, value] of edits) {
    await page.goto(`/support/estimate/${idFor(index)}/edit`);
    await expect(page.getByRole("heading", { name: "요청서 수정", level: 1 })).toBeVisible();
    await page.getByRole("textbox", { name: label }).fill(value);
    await page.getByRole("button", { name: "저장" }).click();
    await expectToast(page, "요청서를 수정했습니다.");
    await expect(page.getByText(value).first()).toBeVisible();
  }
  // 나머지 3곳은 보낸 그대로다
  await page.goto(`/support/estimate/${idFor(WAITING[2])}`);
  await expect(page.getByText(store(WAITING[2]).contactTime)).toBeVisible();
});

test("관리자가 견적 요청에서 요청서를 보고 담당 배정하면, 고객은 더 이상 요청서를 고칠 수 없다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Festimate%2Frequest");
  for (const index of [MAIN, ASSIGNED, QUOTED, IN_PROGRESS]) await assignToMe(page, store(index));

  await loginAsCustomer(page, `/support/estimate/${idFor(MAIN)}`);
  await expect(page.getByText("담당자가 견적서를 작성하고 있습니다")).toBeVisible();
  await expect(page.getByRole("link", { name: "요청서 수정" })).toHaveCount(0);
});

test("담당자가 현장 확인 값을 고치고 재고품·신제품·주문제작 품목을 넣어 견적을 완료한다", async ({
  page,
}) => {
  const seed = store(MAIN);
  await login(page, writeLogin(MAIN));
  await expect(page.getByRole("heading", { name: `${seed.storeName} 견적서 작성` })).toBeVisible();

  // 고객이 붙인 현장 사진이 요청서에 크게 보인다 (관리자 미리보기)
  const preview = page
    .getByRole("region", { name: "요청서" })
    .getByRole("img", { name: `${seed.storeName} 현장.jpg` });
  await expect(preview).toBeVisible();
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  // 현장에 가 보니 주방이 한 평 더 넓었다. 납품은 오픈 2주 전
  await page.getByRole("textbox", { name: "주방 평수" }).fill(String(Number(seed.kitchenArea) + 1));
  await pickDate(page, "납품 예정일", daysLater(seed.openInDays - 14));

  await page.getByRole("button", { name: "+ 제품에서 추가" }).click();
  for (const model of [
    PRODUCTS.gasRange.options[1].modelName,
    PRODUCTS.showcase.options[0].modelName,
    PRODUCTS.sink.options[0].modelName,
  ]) {
    await addFromCatalog(page, model);
  }
  await page.keyboard.press("Escape");
  for (const item of CUSTOM_ITEMS) await addCustomItem(page, item);

  // 가마솥 렌지는 두 대
  const gasRow = itemRow(page, PRODUCTS.gasRange.name);
  await gasRow.getByRole("textbox", { name: /번 수량$/ }).fill("2");
  gasRangeCode = (await gasRow.locator("small").innerText()).trim();
  await expect(page.getByRole("region", { name: "품목" })).toContainText("5줄");

  await page
    .getByRole("textbox", { name: "담당자 의견" })
    .fill(
      "후드·덕트는 현장 실측 후 제작합니다. 가마솥 렌지는 두 대 잡았습니다.\n납품 일정은 인테리어 마감에 맞춰 다시 연락드리겠습니다.",
    );

  quotedTotal = await adminTotal(page);
  await page.getByRole("button", { name: "견적 완료", exact: true }).click();
  await expectToast(page, "견적을 완료했습니다.");
  await expect(page.getByRole("button", { name: "다시 견적 완료" })).toBeVisible();
});

test("고객이 견적 상세와 인쇄 화면에서 견적서를 받는다", async ({ page }) => {
  const seed = store(MAIN);
  await loginAsCustomer(page, "/support/estimate");
  await page.locator(`a[href="/support/estimate/${idFor(MAIN)}"]`).click();

  const sheet = customerSheet(page);
  await expect(sheet).toContainText(PRODUCTS.gasRange.name);
  await expect(sheet).toContainText(PRODUCTS.showcase.name);
  await expect(sheet).toContainText(CUSTOM_ITEMS[0].itemName);
  await expect(sheet).toContainText("(주문제작)");
  await expect(sheet).toContainText(quotedTotal);
  // 견적 완료 뒤에는 고객이 취소할 수 없고, 이 견적서로 결제한다
  await expect(page.getByRole("link", { name: "결제하기" })).toBeVisible();
  await expect(page.getByRole("button", { name: "견적 취소" })).toHaveCount(0);

  // 요청서에 붙인 현장 사진을 다시 내려받을 수 있다
  await page.getByText("요청서 보기").click();
  const file = page.getByRole("link", { name: `${seed.storeName} 현장.jpg` });
  const download = await page.request.get((await file.getAttribute("href"))!);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-type"]).toContain("image/jpeg");

  await page.getByRole("link", { name: "인쇄" }).click();
  await expect(page).toHaveURL(new RegExp(`/support/estimate/${idFor(MAIN)}/print$`));
  await expect(page.getByText(seed.storeName).first()).toBeVisible();
  await expect(page.getByText(quotedTotal).first()).toBeVisible();
});

test("재고를 잡아 둔 수량보다 줄이려 하면 막히고, 잡아 둔 견적 패널에서 그 견적서로 간다", async ({
  page,
}) => {
  const seed = store(MAIN);
  await login(
    page,
    `/login?redirect=${encodeURIComponent(`/admin/product?keyword=${gasRangeCode}`)}`,
  );
  // 그 옵션 줄: 재고 5 (카탈로그 3 + 제품 흐름의 입고 2) · 예약 2 (이 견적) · 판매 가능 3
  const cells = page.getByRole("row").filter({ hasText: gasRangeCode }).getByRole("cell");
  await expect(cells.last()).toHaveText("3");
  await expect(cells.nth(-2)).toHaveText("2");
  const reserved = Number(await cells.nth(-2).innerText());
  await page.getByRole("link", { name: PRODUCTS.gasRange.name }).click();
  await expect(page.getByRole("heading", { name: "제품 수정" })).toBeVisible();

  // 한 대가 진열 중 찍혀서 재고를 잡힌 수량보다 하나 적게 줄이려 한다
  await page.getByRole("textbox", { name: "2번 재고", exact: true }).fill(String(reserved - 1));
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await page.getByRole("button", { name: "잡아 둔 견적 보기" }).click();

  const panel = page.getByRole("dialog", {
    name: `${PRODUCTS.gasRange.name} ${gasRangeCode} 잡아 둔 견적`,
  });
  // 같은 가게 이름이 지난 실행에도 있을 수 있어 이 견적으로 가는 링크가 있는 줄을 집는다
  const mine = panel
    .getByRole("row")
    .filter({ has: page.locator(`a[href="/admin/estimate/${idFor(MAIN)}"]`) });
  await expect(mine).toContainText(seed.storeName);
  await expect(mine).toContainText("(나)");
  await expect(mine).toContainText("2");
  await mine.getByRole("link", { name: "견적 수정" }).click();
  // 고친 재고 수량을 저장하지 않아 먼저 묻는다
  await page
    .getByRole("dialog", { name: "저장하지 않고 나갈까요?" })
    .getByRole("button", { name: "나가기" })
    .click();
  await expect(page).toHaveURL(new RegExp(`/admin/estimate/${idFor(MAIN)}$`));
});

test("고객과 통화해 가마솥 렌지를 한 대로 줄여 다시 견적 완료하면 고객 견적서도 바뀐다", async ({
  page,
}) => {
  await login(page, writeLogin(MAIN));
  await expect(
    page.getByText("고친 내용은 [다시 견적 완료]를 눌러야 고객에게 보입니다."),
  ).toBeVisible();
  await itemRow(page, PRODUCTS.gasRange.name)
    .getByRole("textbox", { name: /번 수량$/ })
    .fill("1");
  revisedTotal = await adminTotal(page);
  expect(revisedTotal).not.toBe(quotedTotal);
  await page.getByRole("button", { name: "다시 견적 완료" }).click();
  await expectToast(page, "견적을 다시 완료했습니다.");

  await loginAsCustomer(page, `/support/estimate/${idFor(MAIN)}`);
  await expect(customerSheet(page)).toContainText(revisedTotal);
  await expect(customerSheet(page)).not.toContainText(quotedTotal);
});

test("다른 가게는 신제품·주문제작만으로 견적을 완료하고, 작성하다 나가면 저장되지 않는다고 묻는다", async ({
  page,
}) => {
  await login(page, writeLogin(QUOTED));
  await page.getByRole("button", { name: "+ 제품에서 추가" }).click();
  await addFromCatalog(page, PRODUCTS.induction.options[0].modelName);
  await addFromCatalog(page, PRODUCTS.worktable.options[1].modelName);
  await page.keyboard.press("Escape");
  await addCustomItem(page, CUSTOM_ITEMS[1]);
  await page
    .getByRole("textbox", { name: "담당자 의견" })
    .fill("신제품이라 발주 후 7~10일 걸립니다.");
  await page.getByRole("button", { name: "견적 완료", exact: true }).click();
  await expectToast(page, "견적을 완료했습니다.");

  // 다른 가게: 품목만 넣고 [← 목록]을 누르면 묻는다
  await page.goto(`/admin/estimate/${idFor(IN_PROGRESS)}`);
  await page.getByRole("button", { name: "+ 제품에서 추가" }).click();
  await addFromCatalog(page, PRODUCTS.warmer.options[0].modelName);
  await page.keyboard.press("Escape");
  await page.goBack();
  const leave = page.getByRole("dialog", { name: "저장하지 않고 나갈까요?" });
  await expect(leave).toBeVisible();
  await leave.getByRole("button", { name: "취소" }).click();
  await expect(leave).toBeHidden();
  await page.getByRole("link", { name: "← 목록" }).click();
  await expect(leave).toBeVisible();
  await leave.getByRole("button", { name: "나가기" }).click();
  await expect(page).not.toHaveURL(new RegExp(`/admin/estimate/${idFor(IN_PROGRESS)}$`));
});

test("관리자가 견적에서 한 가게의 담당자를 다른 직원으로 변경한다", async ({ page }) => {
  const seed = store(ASSIGNED);
  await login(page, "/login?redirect=%2Fadmin%2Fstaff");
  await ensureStaff(page, SECOND_STAFF);

  await page.goto("/admin/estimate");
  await expect(page.getByRole("heading", { name: "견적", exact: true })).toBeVisible();
  const row = adminRow(page, idFor(ASSIGNED));
  await row.getByRole("button", { name: "담당자 변경" }).click();
  const dialog = page.getByRole("dialog", { name: "담당자 변경" });
  await expect(dialog).toContainText(seed.storeName);
  await pick(dialog, "새 담당자", `${SECOND_STAFF.name} (${SECOND_STAFF.userId})`);
  await dialog.getByRole("button", { name: "변경", exact: true }).click();
  await expectToast(page, `담당자를 ${SECOND_STAFF.name}으로 변경했습니다.`);
  await expect(row).toContainText(SECOND_STAFF.name);
});

test("고객이 배정 전 견적을 취소했다가 같은 가게로 다시 요청하고, 관리자는 작성 중이던 견적을 취소한다", async ({
  page,
}) => {
  const byCustomer = store(CANCELED_BY_CUSTOMER);
  await loginAsCustomer(page, `/support/estimate/${idFor(CANCELED_BY_CUSTOMER)}`);
  await page.getByRole("button", { name: "견적 취소" }).click();
  const ask = page.getByRole("dialog", { name: "견적을 취소할까요?" });
  await expect(ask).toContainText(byCustomer.storeName);
  await ask.getByRole("button", { name: "견적 취소" }).click();
  await expectToast(page, "견적을 취소했습니다.");
  await expect(page.getByText("취소한 견적입니다").first()).toBeVisible();

  // 일정을 다시 정한 고객이 같은 가게로 새로 요청한다 (취소한 견적은 그대로 남는다)
  const canceledId = idFor(CANCELED_BY_CUSTOMER);
  rerequestedId = await requestEstimate(page, byCustomer);
  expect(rerequestedId).not.toBe(canceledId);
  idOf.set(byCustomer.storeName, canceledId!);

  // 고객이 다른 업체와 계약해 작성 중이던 견적을 관리자가 취소한다
  const byStaff = store(IN_PROGRESS);
  await login(page, writeLogin(IN_PROGRESS));
  await page.getByRole("button", { name: "견적 취소" }).click();
  const confirm = page.getByRole("dialog", { name: "견적을 취소할까요?" });
  await expect(confirm).toContainText(byStaff.storeName);
  await confirm.getByRole("button", { name: "견적 취소" }).click();
  await expectToast(page, "견적을 취소했습니다.");
  await expect(page).toHaveURL(/status=CANCELED/);
  await expect(adminRow(page, idFor(IN_PROGRESS))).toContainText(byStaff.storeName);
});

test("관리자 목록: 대기 중인 요청, 견적 검색, 견적의 상태가 진행 상황과 맞는다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Festimate%2Frequest");
  // 대기 목록은 오래된 순이 기본이라, 지난 실행의 요청이 쌓이면 이번 가게는 뒤쪽에 있다. 최근 요청순으로 본다
  await pick(page, "정렬", "최근 요청순");
  await expect(page).toHaveURL(/order=CREATED_DESC/);
  for (const index of WAITING) {
    await expect(
      page
        .getByRole("row")
        .filter({ hasText: store(index).storeName })
        .first(),
    ).toBeVisible();
  }

  // 상태를 고르면 입력한 가게 이름도 함께 검색한다
  await page.goto("/admin/estimate");
  const keyword = page.getByRole("textbox", { name: "검색어" });
  await keyword.fill(store(QUOTED).storeName);
  await page.getByRole("radio", { name: "견적 완료" }).check();
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("status") === "QUOTED" &&
      url.searchParams.get("keyword") === store(QUOTED).storeName,
  );

  await expect(adminRow(page, idFor(QUOTED)).getByRole("link", { name: "수정" })).toBeVisible();

  await page.goto("/admin/estimate?status=REQUESTED");
  await expect(page.getByRole("radio", { name: "전체", exact: true })).toBeChecked();
  await expect(page.getByRole("radio", { name: "견적 요청" })).toHaveCount(0);
  const row = (index: number) => adminRow(page, idFor(index));
  await expect(row(MAIN)).toContainText("견적 완료");
  await expect(row(ASSIGNED)).toContainText(SECOND_STAFF.name);
  const canceled = row(CANCELED_BY_CUSTOMER);
  await expect(canceled).toContainText("취소");
  await expect(canceled.getByRole("cell").nth(5)).toHaveText("-");
  await expect(canceled.getByRole("link", { name: "조회" })).toBeVisible();
  await expect(row(IN_PROGRESS)).toContainText("취소");
  await expect(page.getByRole("cell", { name: "견적 요청", exact: true })).toHaveCount(0);

  const storeName = store(MAIN).storeName;
  await keyword.fill(storeName);
  await page.getByRole("button", { name: "검색", exact: true }).click();
  await expect(page).toHaveURL((url) => url.searchParams.get("keyword") === storeName);
  await expect(row(MAIN)).toContainText(storeName);
  const results = page
    .getByRole("table")
    .filter({ has: page.getByRole("columnheader", { name: "가게" }) })
    .locator("tbody tr");
  await expect(
    results.filter({ hasNot: page.getByRole("cell", { name: storeName, exact: true }) }),
  ).toHaveCount(0);
});

test("고객 견적 문의 목록에서 가게마다 진행 상태를 본다", async ({ page }) => {
  await loginAsCustomer(page, "/support/estimate");
  const row = (index: number) =>
    page
      .getByRole("row")
      .filter({ has: page.locator(`a[href="/support/estimate/${idFor(index)}"]`) });
  await expect(row(MAIN)).toContainText("견적 완료");
  await expect(row(QUOTED)).toContainText("견적 완료");
  await expect(row(ASSIGNED)).toContainText("담당자 배정");
  await expect(row(CANCELED_BY_CUSTOMER)).toContainText("취소");
  await expect(row(WAITING[0])).toContainText("견적 요청");
  // 취소한 뒤 새로 보낸 요청은 따로 한 줄이다
  await expect(
    page
      .getByRole("row")
      .filter({ has: page.locator(`a[href="/support/estimate/${rerequestedId}"]`) }),
  ).toContainText("견적 요청");
});
