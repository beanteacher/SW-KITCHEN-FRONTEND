import type { EstimateDto } from "../model/dto/estimateDto";

export const STATUS_LABEL: Record<EstimateDto.Status, string> = {
  REQUESTED: "견적 요청",
  ASSIGNED: "담당자 배정",
  QUOTED: "견적 완료",
  ORDERED: "주문 완료",
  CANCELED: "취소",
};

// 진행 단계 막대·상태 표시가 같은 색을 쓴다
export const STATUS_COLOR: Record<EstimateDto.Status, string> = {
  REQUESTED: "#1a1b1f",
  ASSIGNED: "#d97706",
  QUOTED: "#1a56c4",
  ORDERED: "#1e7b3c",
  CANCELED: "#9a9a9a",
};

// 진행 순서. 취소는 이 줄에 없다
export const STATUS_STEPS: EstimateDto.Status[] = ["REQUESTED", "ASSIGNED", "QUOTED", "ORDERED"];
