import type { ReactNode } from "react";
import type { ProductDto } from "@/entities/product";

// [제품에서 추가] 패널 안에 넣는 제품 목록. 견적 화면을 조립하는 곳에서 넣어 준다
export interface ProductPickerProps {
  addedOptionIds: ReadonlySet<number>;
  onAdd: (
    picked: { product: ProductDto.AdminSummary; option: ProductDto.AdminSummaryOption }[],
  ) => void;
}

export type RenderProductPicker = (props: ProductPickerProps) => ReactNode;
