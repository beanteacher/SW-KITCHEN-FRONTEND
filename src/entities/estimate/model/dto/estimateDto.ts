export * as EstimateDto from "./estimateDto";

// 견적 요청 → 담당자 배정 → 견적 완료 → 주문 완료, 어느 때나 취소
export type Status = "REQUESTED" | "ASSIGNED" | "QUOTED" | "ORDERED" | "CANCELED";
