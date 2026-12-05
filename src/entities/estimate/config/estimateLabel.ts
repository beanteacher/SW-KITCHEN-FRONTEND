import type { EstimateDto } from "../model/dto/estimateDto";

export const BUSINESS_TYPE_LABEL: Record<EstimateDto.BusinessType, string> = {
  KOREAN: "한식",
  CHINESE: "중식",
  JAPANESE: "일식",
  WESTERN: "양식",
  SNACK: "분식",
  CAFE_BAKERY: "카페·베이커리",
  CHICKEN_PUB: "치킨·호프",
  BBQ: "고기구이",
  BUFFET: "뷔페",
  CATERING: "단체급식",
};

export const STORE_STATE_LABEL: Record<EstimateDto.StoreState, string> = {
  NEW: "신규 창업",
  OPERATING: "리모델링",
};

export const GAS_TYPE_LABEL: Record<EstimateDto.GasType, string> = {
  LNG: "LNG",
  LPG: "LPG",
  UNKNOWN: "미확인",
};

export const POWER_TYPE_LABEL: Record<EstimateDto.PowerType, string> = {
  SINGLE: "단상 220V",
  THREE: "삼상 380V",
  UNKNOWN: "미확인",
};

export const ITEM_TYPE_LABEL: Record<EstimateDto.ItemType, string> = {
  NEW: "신제품",
  STOCK: "재고품",
  USED: "중고품",
  CUSTOM: "주문제작",
};
