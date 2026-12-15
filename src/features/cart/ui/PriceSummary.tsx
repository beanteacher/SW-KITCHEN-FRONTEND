import { formatPrice } from "@/shared/lib";
import type { Summary } from "../lib/cartSummary";

interface Props {
  // 장바구니 "구매 금액"·"총 구매 금액", 주문서 "결제 금액"·"총 결제 금액"
  title: string;
  totalLabel: string;
  summary: Summary;
}

// 금액 칸: 테두리 없는 흰 칸. 할인 금액은 파랑, 총 금액 앞에 빨간 할인율
export default function PriceSummary({ title, totalLabel, summary }: Props) {
  return (
    <div>
      <h2 className="mt-1 mb-[18px] text-lg font-bold">{title}</h2>
      <dl className="grid gap-3.5 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-[#333]">상품 금액</dt>
          <dd className="tabular-nums">{formatPrice(summary.listTotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-[#333]">할인 금액</dt>
          <dd className="text-[#2f6be0] tabular-nums">
            {summary.discount > 0 ? `-${formatPrice(summary.discount)}` : "0원"}
          </dd>
        </div>
        <div className="mt-1.5 flex justify-between font-bold">
          <dt className="text-base">{totalLabel}</dt>
          <dd className="text-[17px] tabular-nums">
            {summary.rate > 0 && (
              <em className="mr-1.5 text-[#e5352c] not-italic">{summary.rate}%</em>
            )}
            {formatPrice(summary.saleTotal)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
