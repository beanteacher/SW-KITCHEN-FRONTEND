import { cn } from "@/shared/lib";

interface ButtonStyle {
  variant?: "solid" | "line";
  // md 48px(화면 아래 주 버튼), sm 40px(제목 줄 옆)
  size?: "md" | "sm";
}

// 쇼핑몰 버튼 모양. 링크를 버튼처럼 보여 줄 때도 쓴다. 관리자 화면에는 AdminButton 을 쓴다
export function storeButtonClass({ variant = "solid", size = "md" }: ButtonStyle = {}) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-[4px] border whitespace-nowrap disabled:cursor-default disabled:border-[#ebebeb] disabled:bg-[#ebebeb] disabled:text-[#b5b5b5]",
    variant === "solid"
      ? "border-black bg-black font-semibold text-white"
      : "border-[#d0d0d0] bg-white font-medium text-black",
    size === "md" ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-sm",
  );
}
