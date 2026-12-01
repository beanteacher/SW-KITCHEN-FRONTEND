import { resolve } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { CategorySeed, ProductSeed } from "../data/catalog";

const asset = (name: string) => resolve(`e2e/assets/${name}.png`);

// 칸은 getByLabel 이 아니라 getByRole 로 찾는다. 처음 연 화면은 서버가 보낸 사본이 잠깐(200ms 안) 숨은 상자에 같이 있어서,
// 숨은 것까지 세는 getByLabel 은 칸이 두 개라며 멈춘다. getByRole 은 사람이 보는 칸만 센다

// 관리 화면 드롭다운: 단추를 누르고 목록에서 고른다
export async function pick(scope: Page | Locator, label: string, option: string) {
  await scope.getByRole("combobox", { name: label }).click();
  await scope.getByRole("option", { name: option, exact: true }).click();
}

// 짧은 알림이 떴다가 사라질 때까지 본다. 다음 알림과 섞이지 않게 사라지는 것까지 기다린다
export async function expectToast(page: Page, message: string | RegExp) {
  const toast = page.getByRole("status").filter({ hasText: message });
  await expect(toast).toBeVisible();
  await expect(toast).toBeHidden();
}

// 분류 관리 화면에서 없는 분류만 맨 아래 추가 줄로 넣는다
export async function ensureCategories(page: Page, categories: CategorySeed[]) {
  await page.goto("/admin/category");
  const bigPanel = page.getByRole("region", { name: "대분류" });
  const midPanel = page.getByRole("region", { name: "중분류" });
  await expect(bigPanel.getByRole("row").first()).toBeVisible();

  const addTo = async (panel: Locator, name: string, abbr: string) => {
    const addRow = panel.getByRole("row").last();
    await addRow.getByRole("textbox", { name: "이름", exact: true }).fill(name);
    await addRow.getByRole("textbox", { name: "약어", exact: true }).fill(abbr);
    await addRow.getByRole("button", { name: "추가" }).click();
    await expectToast(page, `"${name}" 분류를 추가했습니다.`);
  };

  for (const big of categories) {
    const bigButton = bigPanel.getByRole("button", { name: big.name, exact: true });
    if ((await bigButton.count()) === 0) await addTo(bigPanel, big.name, big.abbr);
    await bigButton.click();
    await expect(midPanel.getByRole("heading")).toContainText(`${big.name} (${big.abbr})`);
    for (const mid of big.children) {
      const exists = midPanel.getByRole("row").filter({ hasText: `${big.abbr}${mid.abbr}` });
      if ((await exists.count()) === 0) await addTo(midPanel, mid.name, mid.abbr);
      await expect(exists).toContainText(mid.name);
    }
  }
}

// 제품 등록 화면에 사람이 치듯 넣고 [등록]. 새 제품 번호를 돌려준다
export async function registerProduct(page: Page, product: ProductSeed): Promise<number> {
  await page.goto("/admin/product/new");
  await expect(page.getByRole("heading", { name: "제품 등록" })).toBeVisible();

  await page.getByRole("textbox", { name: "제품명", exact: true }).fill(product.name);
  await pick(page, "대분류", product.category[0]);
  await pick(page, "중분류", product.category[1]);
  await page.getByRole("radiogroup", { name: "판매 구분" }).getByText(product.salesType).click();
  await page.getByRole("textbox", { name: "제조사", exact: true }).fill(product.manufacturer);
  await page.getByRole("textbox", { name: "원산지", exact: true }).fill(product.origin);
  const materials = page.getByRole("group", { name: "재질" });
  for (const material of product.materials) await materials.getByText(material).click();

  for (const [index, [name, value]] of product.specs.entries()) {
    await page.getByRole("button", { name: "+ 항목 추가" }).click();
    await page.getByRole("textbox", { name: `${index + 1}번 항목`, exact: true }).fill(name);
    await page.getByRole("textbox", { name: `${index + 1}번 내용`, exact: true }).fill(value);
  }

  for (const [index, option] of product.options.entries()) {
    const n = index + 1;
    if (index > 0) await page.getByRole("button", { name: "+ 옵션 추가" }).click();
    if (option.modelName)
      await page
        .getByRole("textbox", { name: `${n}번 제조사 모델명`, exact: true })
        .fill(option.modelName);
    const [width, depth, height] = option.size;
    await page.getByRole("textbox", { name: `${n}번 가로 mm`, exact: true }).fill(String(width));
    await page.getByRole("textbox", { name: `${n}번 깊이 mm`, exact: true }).fill(String(depth));
    await page.getByRole("textbox", { name: `${n}번 높이 mm`, exact: true }).fill(String(height));
    await page
      .getByRole("textbox", { name: `${n}번 정상가`, exact: true })
      .fill(String(option.listPrice));
    if (option.discount) {
      await page
        .getByRole("group", { name: `${n}번 할인 종류` })
        .getByRole("button", { name: option.discount.type })
        .click();
      await page
        .getByRole("textbox", { name: `${n}번 할인 값`, exact: true })
        .fill(String(option.discount.value));
    }
    if (option.stock !== undefined)
      await page
        .getByRole("textbox", { name: `${n}번 재고`, exact: true })
        .fill(String(option.stock));
    const imageButton = page.getByRole("button", { name: `${n}번 옵션 대표 이미지 올리기` });
    await imageButton
      .locator("xpath=following-sibling::input[@type='file']")
      .setInputFiles(asset(product.image));
    await expect(page.getByRole("button", { name: `${n}번 옵션 대표 이미지 변경` })).toBeVisible();
  }

  if (product.detailImages) {
    await page
      .getByRole("group", { name: "상세 이미지" })
      .locator("input[type=file]")
      .setInputFiles(product.detailImages.map(asset));
    await expect(page.getByRole("group", { name: "상세 이미지" }).getByRole("img")).toHaveCount(
      product.detailImages.length,
    );
  }
  if (product.description)
    await page.getByRole("textbox", { name: "설명 글", exact: true }).fill(product.description);

  await page.getByRole("button", { name: "등록", exact: true }).click();
  await expectToast(page, "등록했습니다.");
  await expect(page).toHaveURL(/\/admin\/product\/\d+\/edit$/);
  return Number(/\/admin\/product\/(\d+)\/edit/.exec(page.url())![1]);
}
