import type { ApiError } from "@/shared/api";

const QUANTITY_FIELD = /^items\[(\d+)\]\.quantity$/;

export interface CompleteFailure {
  // 표 위 빨간 안내
  notice: string;
  // 보낸 품목 순서(0부터) → 이 견적이 가질 수 있는 수량. 그 줄과 수량 칸을 빨갛게 한다
  remaining: Record<number, number>;
  // [다시 불러오기]를 보인다
  reload: boolean;
}

// 견적 완료가 막혀 아무것도 저장되지 않은 두 경우만 읽는다. 그 밖의 실패는 null
export function completeFailure(error: ApiError): CompleteFailure | null {
  if (error.code === "ESTIMATE_STOCK_SHORT") {
    const remaining: Record<number, number> = {};
    for (const { field, message } of error.fieldErrors) {
      const line = QUANTITY_FIELD.exec(field);
      const qty = /\d+/.exec(message);
      if (line && qty) remaining[Number(line[1])] = Number(qty[0]);
    }
    return {
      notice:
        "남은 수량이 모자란 품목이 있어 견적 완료하지 못했습니다. 아무것도 저장하지 않았습니다. 아래 빨간 줄의 수량을 줄이거나 빼 주세요.",
      remaining,
      reload: false,
    };
  }
  if (error.code === "ESTIMATE_MODIFIED") {
    // 누가 완료했는지는 응답에 없어 "다른 사람"으로 쓴다
    return {
      notice:
        "이 화면을 연 뒤 다른 사람이 먼저 견적을 완료했습니다. 아무것도 저장하지 않았습니다. 다시 불러오면 고친 내용은 사라집니다.",
      remaining: {},
      reload: true,
    };
  }
  return null;
}

// 수량이 모자란 줄 아래 빨간 글씨
export const shortLineMessage = (remaining: number) =>
  remaining > 0
    ? `판매 가능 수량이 ${remaining}개입니다. 수량을 ${remaining} 이하로 줄이거나 빼 주세요.`
    : "판매 가능 수량이 없습니다. 이 품목을 빼 주세요.";
