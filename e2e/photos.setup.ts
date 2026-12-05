import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "@playwright/test";
import { PRODUCTS, type ProductSeed } from "./data/catalog";
import { MORE_PRODUCTS } from "./data/catalogMore";
import { STORES } from "./data/estimates";

// 시나리오 제품 사진을 내려받는다 (pnpm e2e:photos). 업소용 주방 설비 쇼핑몰(주방뱅크)의 그 제품 페이지 사진이다.
// 남의 사진이라 저장소에 올리지 않고 내 컴퓨터의 e2e/assets/photos 에만 둔다 (.gitignore). 이미 받은 것은 건너뛴다
const SITE = "https://www.jubangbank.co.kr";
const OUT = resolve("e2e/assets/photos");
const HEADERS = { "User-Agent": "Mozilla/5.0 (sw-kitchen local e2e photo fetch)" };

async function download(path: string, file: string) {
  // 파일 이름에 괄호·한글이 있는 사진이 있어 주소로 바꿀 때 한 번만 인코딩한다
  const response = await fetch(`${SITE}/${encodeURI(decodeURI(path))}`, { headers: HEADERS });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
}

// 견적 요청에 붙이는 가게 현장 사진 (위키미디어 공용, 자유 이용 사진)
test("가게 현장 사진을 받는다", async () => {
  const dir = resolve(OUT, "sites");
  mkdirSync(dir, { recursive: true });
  for (const [index, store] of STORES.entries()) {
    const file = resolve(dir, `${index}.jpg`);
    if (existsSync(file)) continue;
    const response = await fetch(store.sitePhoto.url, {
      headers: { "User-Agent": "sw-kitchen-e2e/1.0 (local test data)" },
    });
    if (!response.ok) throw new Error(`${store.storeName} 현장 사진 ${response.status}`);
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    await new Promise((done) => setTimeout(done, 1_000));
  }
});

test("시나리오 제품 사진을 받는다", async () => {
  test.setTimeout(10 * 60_000);
  const all: (readonly [string, ProductSeed])[] = [
    ...Object.entries(PRODUCTS),
    ...MORE_PRODUCTS.map((product) => [product.key, product] as const),
  ];
  for (const [key, product] of all) {
    const dir = resolve(OUT, key);
    const detailCount = product.detailImages ?? 0;
    const files = [
      "main.jpg",
      ...Array.from({ length: detailCount }, (_, i) => `detail-${i + 1}.jpg`),
    ];
    if (files.every((file) => existsSync(resolve(dir, file)))) continue;

    const html = await (
      await fetch(`${SITE}/goods/detail.asp?gno=${product.photo}`, { headers: HEADERS })
    ).text();
    const main = /data\/base\/goods\/big\/[^"'\s>]+/.exec(html)?.[0];
    if (!main)
      throw new Error(`${key}: 제품 페이지(${product.photo})에서 대표 사진을 찾지 못했습니다`);
    // 상세 사진은 추가 사진 칸(etc)을 먼저, 없으면 설명 글 사진(editor)을 쓴다
    const details = [
      ...new Set(html.match(/data\/base\/goods\/etc\/[^"'\s>]+/g) ?? []),
      ...new Set(html.match(/data\/base\/editor\/[^"'\s>]+\.(?:jpg|jpeg|png)/gi) ?? []),
    ];
    if (details.length < detailCount)
      throw new Error(`${key}: 상세 사진이 ${details.length}장뿐입니다`);

    mkdirSync(dir, { recursive: true });
    await download(main, resolve(dir, "main.jpg"));
    for (const [index, path] of details.slice(0, detailCount).entries()) {
      await download(path, resolve(dir, `detail-${index + 1}.jpg`));
    }
    // 쇼핑몰에 부담을 주지 않게 제품 사이에 쉰다
    await new Promise((done) => setTimeout(done, 1_000));
  }
});
