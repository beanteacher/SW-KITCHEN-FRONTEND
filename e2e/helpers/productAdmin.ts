import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { CategorySeed, ProductSeed } from "../data/catalog";

// 제품 사진 (pnpm e2e:photos 로 받아 둔 쇼핑몰 사진)
function photo(key: string, file: string) {
  const path = resolve(`e2e/assets/photos/${key}/${file}`);
  if (!existsSync(path)) {
    throw new Error(`제품 사진이 없습니다. pnpm e2e:photos 를 먼저 실행해 주세요 (${key}/${file})`);
  }
  return path;
}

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

const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

// 등록·수정 화면 폼을 카탈로그 값으로 채운다. 수정이면 이미 있는 줄·사진은 두고 값만 맞추고,
// 재고는 견적에 잡혀 있는 수량 위에 카탈로그 재고만큼 더해 판매 가능 수량이 카탈로그와 같게 한다 (재고 조사)
async function fillProduct(page: Page, key: string, product: ProductSeed, isEdit: boolean) {
  await box(page, "제품명").fill(product.name);
  await pick(page, "대분류", product.category[0]);
  await pick(page, "중분류", product.category[1]);
  await page.getByRole("radiogroup", { name: "판매 구분" }).getByText(product.salesType).click();
  await box(page, "제조사").fill(product.manufacturer);
  await box(page, "원산지").fill(product.origin);
  const materials = page.getByRole("group", { name: "재질" });
  for (const material of ["스테인리스", "알루미늄", "철", "플라스틱"] as const) {
    await materials
      .getByRole("checkbox", { name: material })
      .setChecked(product.materials.includes(material));
  }

  for (const [index, [name, value]] of product.specs.entries()) {
    if ((await page.getByRole("textbox", { name: `${index + 1}번 항목` }).count()) === 0) {
      await page.getByRole("button", { name: "+ 항목 추가" }).click();
    }
    await box(page, `${index + 1}번 항목`).fill(name);
    await box(page, `${index + 1}번 내용`).fill(value);
  }

  for (const [index, option] of product.options.entries()) {
    const n = index + 1;
    if (!isEdit && index > 0) await page.getByRole("button", { name: "+ 옵션 추가" }).click();
    await box(page, `${n}번 제조사 모델명`).fill(option.modelName ?? "");
    const [width, depth, height] = option.size;
    await box(page, `${n}번 가로 mm`).fill(String(width));
    await box(page, `${n}번 깊이 mm`).fill(String(depth));
    await box(page, `${n}번 높이 mm`).fill(String(height));
    await box(page, `${n}번 정상가`).fill(String(option.listPrice));
    const discount = option.discount ?? { type: "없음", value: 0 };
    await page
      .getByRole("group", { name: `${n}번 할인 종류` })
      .getByRole("button", { name: discount.type, exact: true })
      .click();
    if (option.discount) await box(page, `${n}번 할인 값`).fill(String(discount.value));
    if (option.stock !== undefined) {
      const stock = box(page, `${n}번 재고`);
      const reservedText = await stock
        .locator("xpath=ancestor::td[1]")
        .getByText(/^예약 \d+$/)
        .textContent({ timeout: 500 })
        .catch(() => null);
      const reserved = Number(/\d+/.exec(reservedText ?? "")?.[0] ?? 0);
      await stock.fill(String(option.stock + reserved));
    }
    const upload = page.getByRole("button", { name: `${n}번 옵션 대표 이미지 올리기` });
    if (await upload.isVisible()) {
      await upload
        .locator("xpath=following-sibling::input[@type='file']")
        .setInputFiles(photo(key, "main.jpg"));
      await expect(
        page.getByRole("button", { name: `${n}번 옵션 대표 이미지 변경` }),
      ).toBeVisible();
    }
  }

  const detail = page.getByRole("group", { name: "상세 이미지" });
  if (product.detailImages && (await detail.getByRole("img").count()) === 0) {
    const files = Array.from({ length: product.detailImages }, (_, i) =>
      photo(key, `detail-${i + 1}.jpg`),
    );
    await detail.locator("input[type=file]").setInputFiles(files);
    await expect(detail.getByRole("img")).toHaveCount(files.length);
  }
  await box(page, "설명 글").fill(product.description ?? "");
}

// 같은 이름의 제품이 이미 있으면 그 번호, 없으면 null (관리 목록 API 로 찾는다)
async function findProduct(page: Page, name: string): Promise<number | null> {
  const response = await page.request.get("/api/v1/admin/product", {
    headers: { "X-Requested-With": "XMLHttpRequest" },
    params: { keyword: name, page: 1, size: 50 },
  });
  const { data } = (await response.json()) as {
    data: { content: { id: number; name: string }[] };
  };
  return data.content.find((item) => item.name === name)?.id ?? null;
}

// 없으면 제품 등록 화면에서 사람이 치듯 넣어 [등록]하고, 있으면 수정 화면에서 카탈로그 값으로 맞춰 [저장]한다.
// 같은 제품이 실행마다 한 벌씩 쌓이지 않는다. 제품 번호를 돌려준다
export async function upsertProduct(page: Page, key: string, product: ProductSeed) {
  const existing = await findProduct(page, product.name);
  if (existing === null) {
    await page.goto("/admin/product/new");
    await expect(page.getByRole("heading", { name: "제품 등록" })).toBeVisible();
    await fillProduct(page, key, product, false);
    await page.getByRole("button", { name: "등록", exact: true }).click();
    await expectToast(page, "등록했습니다.");
    await expect(page).toHaveURL(/\/admin\/product\/\d+\/edit$/);
    return Number(/\/admin\/product\/(\d+)\/edit/.exec(page.url())![1]);
  }

  await page.goto(`/admin/product/${existing}/edit`);
  await expect(box(page, "제품명")).toHaveValue(product.name);
  await fillProduct(page, key, product, true);
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expectToast(page, "저장했습니다.");
  return existing;
}
