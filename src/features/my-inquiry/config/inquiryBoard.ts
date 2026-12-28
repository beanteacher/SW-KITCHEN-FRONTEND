import type { InquiryDto } from "@/entities/inquiry";

interface BoardInfo {
  name: string;
  path: string;
  placeholder: string;
}

// 두 게시판은 화면이 같고 이름·주소·예시 글만 다르다
export const INQUIRY_BOARD: Record<InquiryDto.Board, BoardInfo> = {
  PERSONAL: {
    name: "1:1 문의",
    path: "/support/inquiry",
    placeholder: "문의할 내용을 입력해 주세요.",
  },
  CUSTOM: {
    name: "주문제작 문의",
    path: "/support/custom-inquiry",
    placeholder: "원하는 품목, 치수(가로·세로·높이), 수량을 입력해 주세요.",
  },
};

export const boardOfKind = (kind: InquiryDto.Kind): InquiryDto.Board =>
  kind === "CUSTOM" ? "CUSTOM" : "PERSONAL";
