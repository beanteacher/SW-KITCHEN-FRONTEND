import type { ProductSeed } from "./catalog";
import more from "./catalog-more.json";

// 업소용 주방 설비 쇼핑몰(주방뱅크) 제품 90개 (이름·가격·규격·모델은 그 페이지에서 옮겼다. 사진은 pnpm e2e:photos 로 받는다)
// 앞의 카탈로그 10개와 합쳐 100개. 50개는 화면으로, 50개는 API 로 넣는다
export interface MoreProduct extends ProductSeed {
  key: string;
}

const ALL = more as MoreProduct[];

// 9개마다 5개는 API, 4개는 화면 → API 50개, 화면 40개 (분류가 두 쪽에 고루 섞인다)
export const MORE_BY_API = ALL.filter((_, index) => index % 9 < 5);
export const MORE_BY_SCREEN = ALL.filter((_, index) => index % 9 >= 5);
export const MORE_PRODUCTS = ALL;
