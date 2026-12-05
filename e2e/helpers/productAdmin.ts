import { existsSync, readFileSync } from "node:fs";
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

// 분류 표의 한 줄에서 [수정]을 눌러 이름을 바꾸고 Enter 로 저장한다
export async function renameCategory(page: Page, panel: Locator, from: Locator, name: string) {
  await from.getByRole("button", { name: "수정" }).click();
  const editing = panel
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: "저장" }) });
  const input = editing.getByRole("textbox", { name: "이름", exact: true });
  await input.fill(name);
  await input.press("Enter");
  await expectToast(page, "저장했습니다.");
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

const API_HEADERS = { "X-Requested-With": "XMLHttpRequest" };

const box = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

// 제품 등록 화면 폼을 카탈로그 값으로 채운다
async function fillProduct(page: Page, key: string, product: ProductSeed) {
  await box(page, "제품명").fill(product.name);
  await pick(page, "대분류", product.category[0]);
  await pick(page, "중분류", product.category[1]);
  await page.getByRole("radiogroup", { name: "판매 구분" }).getByText(product.salesType).click();
  await box(page, "제조사").fill(product.manufacturer);
  await box(page, "원산지").fill(product.origin);
  const materials = page.getByRole("group", { name: "재질" });
  for (const material of product.materials) {
    await materials.getByRole("checkbox", { name: material }).check();
  }

  for (const [index, [name, value]] of product.specs.entries()) {
    await page.getByRole("button", { name: "+ 항목 추가" }).click();
    await box(page, `${index + 1}번 항목`).fill(name);
    await box(page, `${index + 1}번 내용`).fill(value);
  }

  for (const [index, option] of product.options.entries()) {
    const n = index + 1;
    if (index > 0) await page.getByRole("button", { name: "+ 옵션 추가" }).click();
    if (option.modelName) await box(page, `${n}번 제조사 모델명`).fill(option.modelName);
    const [width, depth, height] = option.size;
    await box(page, `${n}번 가로 mm`).fill(String(width));
    await box(page, `${n}번 깊이 mm`).fill(String(depth));
    await box(page, `${n}번 높이 mm`).fill(String(height));
    await box(page, `${n}번 정상가`).fill(String(option.listPrice));
    if (option.discount) {
      await page
        .getByRole("group", { name: `${n}번 할인 종류` })
        .getByRole("button", { name: option.discount.type, exact: true })
        .click();
      await box(page, `${n}번 할인 값`).fill(String(option.discount.value));
    }
    if (option.stock !== undefined) await box(page, `${n}번 재고`).fill(String(option.stock));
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
  if (product.detailImages) {
    const files = Array.from({ length: product.detailImages }, (_, i) =>
      photo(key, `detail-${i + 1}.jpg`),
    );
    await detail.locator("input[type=file]").setInputFiles(files);
    await expect(detail.getByRole("img")).toHaveCount(files.length);
  }
  if (product.description) await box(page, "설명 글").fill(product.description);
}

// 제품 등록 화면에서 사람이 치듯 넣어 [등록]한다. 시작할 때 DB 를 비우므로 늘 새로 만든다
// (이름이 같은 다른 모델이 있을 수 있어 이름으로 찾아 고치지 않는다). 새 제품 번호를 돌려준다
export async function registerProduct(page: Page, key: string, product: ProductSeed) {
  await page.goto("/admin/product/new");
  await expect(page.getByRole("heading", { name: "제품 등록" })).toBeVisible();
  await fillProduct(page, key, product);
  await page.getByRole("button", { name: "등록", exact: true }).click();
  await expectToast(page, "등록했습니다.");
  await expect(page).toHaveURL(/\/admin\/product\/\d+\/edit$/);
  return Number(/\/admin\/product\/(\d+)\/edit/.exec(page.url())![1]);
}

const MATERIAL_CODE = {
  스테인리스: "STAINLESS",
  알루미늄: "ALUMINUM",
  철: "STEEL",
  플라스틱: "PLASTIC",
};
const SALES_TYPE_CODE = { 신제품: "NEW", 재고품: "STOCK", 중고품: "USED" };
const DISCOUNT_CODE = { "%": "RATE", 원: "AMOUNT" };

// 분류 이름("대분류/중분류") → 중분류 번호
export async function categoryIds(page: Page) {
  type Node = { id: number; name: string; children?: Node[] };
  const response = await page.request.get("/api/v1/admin/category", { headers: API_HEADERS });
  const { data } = (await response.json()) as { data: Node[] };
  return new Map(
    data.flatMap((big) => (big.children ?? []).map((mid) => [`${big.name}/${mid.name}`, mid.id])),
  );
}

// 사진을 관리자 사진 API 로 올린다 (로컬 S3 에 저장된다). 저장소 키를 돌려준다
async function uploadPhoto(page: Page, key: string, file: string) {
  const response = await page.request.post("/api/v1/admin/image", {
    headers: API_HEADERS,
    multipart: {
      file: {
        name: `${key}-${file}`,
        mimeType: "image/jpeg",
        buffer: readFileSync(photo(key, file)),
      },
    },
  });
  if (!response.ok()) throw new Error(`${key}/${file} 사진 올리기 ${response.status()}`);
  return ((await response.json()) as { data: { key: string } }).data.key;
}

// 제품을 관리자 API 로 바로 등록한다 (화면을 거치지 않는 대량 등록). 사진도 같은 API 로 올린다
export async function createProductByApi(
  page: Page,
  key: string,
  product: ProductSeed,
  categories: Map<string, number>,
) {
  const categoryId = categories.get(product.category.join("/"));
  if (!categoryId)
    throw new Error(`${product.name}: 분류 ${product.category.join("/")} 가 없습니다`);
  const mainImageKey = await uploadPhoto(page, key, "main.jpg");
  const detailImageKeys = [];
  for (let i = 1; i <= (product.detailImages ?? 0); i++) {
    detailImageKeys.push(await uploadPhoto(page, key, `detail-${i}.jpg`));
  }
  const response = await page.request.post("/api/v1/admin/product", {
    headers: API_HEADERS,
    data: {
      categoryId,
      name: product.name,
      salesType: SALES_TYPE_CODE[product.salesType],
      manufacturer: product.manufacturer,
      origin: product.origin,
      description: product.description ?? "",
      materials: product.materials.map((material) => MATERIAL_CODE[material]),
      specs: product.specs.map(([name, value]) => ({ name, value })),
      imageKeys: [],
      detailImageKeys,
      options: product.options.map((option) => ({
        modelName: option.modelName ?? "",
        widthMm: option.size[0],
        depthMm: option.size[1],
        heightMm: option.size[2],
        listPrice: option.listPrice,
        discountType: option.discount ? DISCOUNT_CODE[option.discount.type] : "NONE",
        discountValue: option.discount?.value ?? null,
        stockQty: product.salesType === "신제품" ? null : (option.stock ?? 0),
        mainImageKey,
        imageKeys: [],
      })),
    },
  });
  if (!response.ok())
    throw new Error(`${product.name} 등록 ${response.status()} ${await response.text()}`);
  return ((await response.json()) as { data: { id: number } }).data.id;
}
