import { cn } from "@/shared/lib";
import { STATUS_COLOR, STATUS_LABEL, STATUS_STEPS } from "../config/statusLabel";
import type { EstimateDto } from "../model/dto/estimateDto";

interface Props {
  status: EstimateDto.Status;
}

// 고객 목록의 진행 칸: 점 네 개. 지금까지 온 점·선은 지금 상태의 색, 남은 점은 회색, 취소는 모두 옅은 회색
export function EstimateStatusDots({ status }: Props) {
  const reached = STATUS_STEPS.indexOf(status);

  return (
    <span
      aria-hidden
      className="inline-flex items-center"
      style={{ "--status-color": STATUS_COLOR[status] } as React.CSSProperties}
    >
      {STATUS_STEPS.map((step, index) => {
        const on = index <= reached;
        return (
          <span key={step} className="flex items-center">
            {index > 0 && (
              <span
                className={cn(
                  "h-0.5 w-[18px]",
                  status === "CANCELED"
                    ? "bg-[#e8e8e8]"
                    : on
                      ? "bg-(--status-color)"
                      : "bg-[#e0e0e0]",
                )}
              />
            )}
            <span
              className={cn(
                "size-2 rounded-full",
                status === "CANCELED"
                  ? "bg-[#e8e8e8]"
                  : on
                    ? "bg-(--status-color)"
                    : "bg-[#e0e0e0]",
              )}
            />
          </span>
        );
      })}
    </span>
  );
}

interface BadgeProps extends Props {
  // 관리 화면은 각진 도장형(굵은 테두리·굵은 글자)
  variant?: "store" | "admin";
}

// 상태 칸: 상태 색 테두리 글자
export default function EstimateStatusBadge({ status, variant = "store" }: BadgeProps) {
  return (
    <span
      style={{ color: STATUS_COLOR[status], borderColor: STATUS_COLOR[status] }}
      className={cn(
        "inline-flex items-center text-xs whitespace-nowrap",
        variant === "admin"
          ? "h-5 border-[1.5px] px-1.5 leading-[17px] font-bold"
          : "h-6 rounded-[4px] border px-2 font-semibold",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
