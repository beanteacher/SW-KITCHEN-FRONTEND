interface Size {
  widthMm?: number;
  depthMm?: number;
  heightMm?: number;
}

// 관리 화면 규격 칸. 견적서 품목 규격과 같은 "가로*깊이*높이" 모양이다 (mm, 쉼표 없음)
export function formatSpec({ widthMm, depthMm, heightMm }: Size) {
  if (widthMm == null || depthMm == null || heightMm == null) return "";
  return `${widthMm}*${depthMm}*${heightMm}`;
}
