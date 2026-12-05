"use client";

import { EstimateWritePage } from "@/features/estimate-admin-write";
import { ProductOptionPicker } from "@/features/product-admin-list";

// 견적서 작성 화면 + [제품에서 추가] 패널 안의 제품 목록(제품 관리와 같은 표)
export default function EstimateWriteAdmin() {
  return <EstimateWritePage renderProductPicker={(props) => <ProductOptionPicker {...props} />} />;
}
