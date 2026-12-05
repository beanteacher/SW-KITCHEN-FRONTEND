import { cn, formatStoreDate, formatStoreTime } from "@/shared/lib";

export interface Step {
  name: string;
  // 그 단계에 들어간 일시. 아직이면 비운다
  at?: string | null;
}

interface Props {
  steps: Step[];
  // 지금 단계 번호(0부터)
  current: number;
  // 지금 단계의 색. 지나온 점·선도 이 색 하나로 칠한다
  color: string;
  // 멈춘 일(취소)이면 막대를 흐리게 하고 아래에 이 한 줄을 둔다
  stoppedNote?: string;
}

// 고객 화면의 진행 단계 막대 (견적 상세, 이후 주문 상세)
export default function StepProgress({ steps, current, color, stoppedNote }: Props) {
  const stopped = stoppedNote !== undefined;

  return (
    <div>
      <ol
        aria-label="진행 단계"
        className="flex leading-[normal]"
        style={{ "--step-color": color } as React.CSSProperties}
      >
        {steps.map((step, index) => {
          const done = index < current;
          const now = index === current;
          const reached = (done || now) && !stopped;
          return (
            <li
              key={step.name}
              aria-current={now && !stopped ? "step" : undefined}
              className={cn(
                "relative flex-1 pt-[26px] text-center text-[13px]",
                stopped
                  ? "text-[#c4c4c4]"
                  : now
                    ? "font-bold text-(--step-color)"
                    : done
                      ? "text-[#555]"
                      : "text-[#a3a3a3]",
              )}
            >
              {index > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-[9px] right-1/2 h-0.5 w-full",
                    stopped ? "bg-[#eee]" : reached ? "bg-(--step-color)" : "bg-[#e5e5e5]",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "absolute left-1/2 z-[1] -translate-x-1/2 rounded-full",
                  now && !stopped
                    ? "top-0 size-5 border-[6px] border-(--step-color) bg-white"
                    : cn(
                        "top-1 size-3",
                        stopped ? "bg-[#e5e5e5]" : done ? "bg-(--step-color)" : "bg-[#d9d9d9]",
                      ),
                )}
              />
              {step.name}
              {step.at && (
                <small
                  className={cn(
                    "mt-0.5 block text-[11px] leading-[1.4] font-normal tabular-nums",
                    stopped ? "text-[#c4c4c4]" : "text-[#9a9a9a]",
                  )}
                >
                  <b
                    className={cn("block font-medium", stopped ? "text-[#c4c4c4]" : "text-[#555]")}
                  >
                    {formatStoreDate(step.at)}
                  </b>
                  {formatStoreTime(step.at)}
                </small>
              )}
            </li>
          );
        })}
      </ol>
      {stopped && <p className="mt-3 text-center text-[13px] text-[#8a8a8a]">{stoppedNote}</p>}
    </div>
  );
}
