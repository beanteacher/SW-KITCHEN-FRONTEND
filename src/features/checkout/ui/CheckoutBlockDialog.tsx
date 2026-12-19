"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/shared/lib";
import { Dialog, storeButtonClass } from "@/shared/ui";

// 결제하기·결제 확인이 막혔을 때 뜨는 안내 창 하나 (주문 불가·가격 변경·결제 불가·결제 취소·결제 확인 중)
export type BlockNotice =
  | { kind: "short"; lines: { name: string; note: string }[] }
  | { kind: "priceChanged" }
  | { kind: "estimateChanged"; estimateId: number }
  | { kind: "paymentCanceled"; message: string }
  | { kind: "slow" };

interface Props {
  notice: BlockNotice;
  onClose: () => void;
}

export default function CheckoutBlockDialog({ notice, onClose }: Props) {
  const router = useRouter();
  const go = (href: string) => () => router.push(href);

  const { title, body, action } = (() => {
    switch (notice.kind) {
      case "short":
        return {
          title: "주문 불가",
          body: (
            <>
              남은 수량이 모자란 상품이 있습니다. 장바구니에서 수량을 줄인 뒤 다시 주문해 주세요.
              <ul className="mt-2 list-disc pl-[18px] leading-[1.7]">
                {notice.lines.map((line, index) => (
                  <li key={index}>
                    {line.name} <small className="text-[#8a8a8a]">{line.note}</small>
                  </li>
                ))}
              </ul>
            </>
          ),
          action: { label: "장바구니로 이동", onClick: go("/cart") },
        };
      case "priceChanged":
        return {
          title: "가격 변경",
          body: "주문서를 연 뒤 상품 가격이 바뀌었습니다. 장바구니에서 바뀐 금액을 확인하고 다시 주문해 주세요.",
          action: { label: "장바구니로 이동", onClick: go("/cart") },
        };
      case "estimateChanged":
        return {
          title: "결제 불가",
          body: "견적서가 바뀌었습니다. 견적서를 다시 확인한 뒤 결제해 주세요.",
          action: {
            label: "견적서 보기",
            onClick: go(`/support/estimate/${notice.estimateId}`),
          },
        };
      case "paymentCanceled":
        return {
          title: "결제 취소",
          body: (
            <>
              {notice.message}
              <br />
              결제한 금액은 취소되었습니다.
            </>
          ),
          action: { label: "확인", onClick: onClose },
        };
      case "slow":
        return {
          title: "결제 확인 중",
          body: "결제 확인이 늦어지고 있습니다. 마이페이지 주문 내역에서 확인해 주세요.",
          action: { label: "주문 내역 보기", onClick: go("/my/order") },
        };
    }
  })();

  return (
    <Dialog
      variant="store"
      open
      onClose={onClose}
      title={title}
      titleClassName={notice.kind === "slow" ? undefined : "text-danger"}
      actions={
        <button
          type="button"
          onClick={action.onClick}
          className={cn(storeButtonClass({ size: "sm" }), "px-6")}
        >
          {action.label}
        </button>
      }
    >
      {body}
    </Dialog>
  );
}
