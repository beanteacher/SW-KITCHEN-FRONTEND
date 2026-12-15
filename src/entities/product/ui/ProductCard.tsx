import { Refrigerator } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn, formatPrice } from "@/shared/lib";
import { formatDiscount } from "../lib/formatDiscount";
import type { ProductDto } from "../model/dto/productDto";
import SalesTypeBadge from "./SalesTypeBadge";

interface Props {
  product: ProductDto.Summary;
  // 신제품 목록은 모두 신제품이라 판매 구분을 숨긴다
  showSalesType?: boolean;
  // 이미지와 글 사이 버튼 ([담기]). 링크 밖에 두어 따로 동작한다
  action?: ReactNode;
}

// 목록 카드: 세로 이미지 → [담기] → 판매 구분 · 제조사 · 제품명 · 가격. [담기] 말고는 상세로 가는 링크다
export default function ProductCard({ product, showSalesType = true, action }: Props) {
  const {
    listPrice = 0,
    salePrice = 0,
    discountType = "NONE",
    discountValue = null,
    varies,
  } = product.price ?? {};
  const discount = formatDiscount(discountType, discountValue);

  const href = `/product/${product.id}`;

  return (
    <div className="flex flex-col text-[#333]">
      {/* 같은 곳으로 가는 링크가 둘이라 이미지 링크는 키보드·화면 읽기에서 건너뛴다 */}
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden
        className={cn(
          "grid aspect-[249/320] place-items-center overflow-hidden rounded-[4px] bg-[#f5f5f5] text-[#a3a3a3]",
          action ? "mb-1.5" : "mb-2",
        )}
      >
        {product.mainImageUrl ? (
          // 올린 이미지는 저장소 주소라 next/image 최적화를 거치지 않는다
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.mainImageUrl} alt="" className="size-full object-cover" />
        ) : (
          <Refrigerator className="size-[46%]" strokeWidth={1.5} aria-hidden />
        )}
      </Link>
      {action && <div className="mb-2">{action}</div>}
      <Link href={href} className="flex flex-col">
        {showSalesType && product.salesType && (
          <span className="mb-1">
            <SalesTypeBadge salesType={product.salesType} />
          </span>
        )}
        <span className="mb-1 truncate text-[13px] leading-[18px] font-semibold text-black">
          {product.manufacturer}
        </span>
        <strong className="line-clamp-2 text-base leading-6 font-normal">{product.name}</strong>
        <span className="mt-2">
          {discount && (
            <s className="block text-sm leading-4 text-[#bcc4cc]">{formatPrice(listPrice)}</s>
          )}
          <span className="text-base leading-6 font-bold text-[#222]">
            {discount && <span className="mr-1 text-[#fa622f]">{discount}</span>}
            {formatPrice(salePrice)}
            {varies && "~"}
          </span>
        </span>
      </Link>
    </div>
  );
}
