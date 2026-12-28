import type { ProductDto } from "../model/dto/productDto";
import SalesTypeBadge from "./SalesTypeBadge";

interface Props {
  // 견적·주문 품목 구분: 판매 구분 셋 + 주문제작
  itemType: ProductDto.SalesType | "CUSTOM";
}

// 관리 화면 품목 표의 구분 칸. 주문제작품은 제품이 아니라서 갈색 점선 도장
export default function ItemTypeBadge({ itemType }: Props) {
  if (itemType !== "CUSTOM") return <SalesTypeBadge salesType={itemType} variant="admin" />;
  return (
    <span className="inline-flex h-5 items-center border-[1.5px] border-dashed border-[#8a4b00] px-1.5 text-xs font-bold tracking-[0.5px] text-[#8a4b00]">
      주문제작
    </span>
  );
}
