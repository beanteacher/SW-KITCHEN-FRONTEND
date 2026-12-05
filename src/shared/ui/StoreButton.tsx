import { cn } from "@/shared/lib";

const VARIANT = {
  solid: "border-black bg-black font-semibold text-white",
  line: "border-[#d0d0d0] bg-white font-medium text-black",
  print: "border-[#eef0f3] bg-[#eef0f3] font-medium text-ink",
  dangerLine: "border-[#e2a9ab] bg-white font-medium text-danger",
  danger: "border-danger bg-danger font-semibold text-white",
};

const SIZE = {
  md: "h-12 px-6 text-[15px]",
  action: "h-11 px-6 text-sm",
  sm: "h-10 px-4 text-sm",
};

interface ButtonStyle {
  // print 는 [인쇄](회색 바탕), dangerLine 은 화면 위 [견적 취소] 같은 되돌릴 수 없는 일, danger 는 묻는 창의 실행 버튼
  variant?: keyof typeof VARIANT;
  // md 48px(화면 아래 주 버튼), action 44px(상세 아래 버튼 줄), sm 40px(제목 줄 옆·창 안)
  size?: keyof typeof SIZE;
}

// 쇼핑몰 버튼 모양. 링크를 버튼처럼 보여 줄 때도 쓴다. 관리자 화면에는 AdminButton 을 쓴다
export function storeButtonClass({ variant = "solid", size = "md" }: ButtonStyle = {}) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-[4px] border whitespace-nowrap disabled:cursor-default disabled:border-[#ebebeb] disabled:bg-[#ebebeb] disabled:text-[#b5b5b5]",
    VARIANT[variant],
    SIZE[size],
  );
}
