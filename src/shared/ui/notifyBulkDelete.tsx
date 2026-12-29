import type { BulkDeleteResponse } from "@/shared/api";
import { toast } from "@/shared/lib";

// 모두 삭제했으면 짧게 알리고, 실패한 항목이 있으면 알림 창에 넣을 내용을 돌려준다.
export function notifyBulkDelete(
  noun: string,
  { deletedCount, failedCount, failed }: BulkDeleteResponse,
) {
  const success = `${noun} ${deletedCount}개를 삭제했습니다.`;
  if (failedCount === 0) {
    toast(success);
    return null;
  }

  const failure = `${failedCount}개는 삭제하지 못했습니다.`;
  return {
    kind: "warning" as const,
    title: deletedCount ? "일부만 삭제했습니다" : "삭제 불가",
    message: (
      <>
        {deletedCount ? `${success} ${failure}` : failure}
        <ul className="mt-3 max-h-[clamp(3rem,calc(100dvh-240px),40dvh)] space-y-2 overflow-y-auto">
          {failed.map(({ id, name, message }) => (
            <li key={id} className="flex justify-between gap-3 wrap-anywhere">
              <strong className="text-ink">{name ?? `#${id}`}</strong>
              <span className="max-w-[55%] shrink-0 text-right text-gray-600">{message}</span>
            </li>
          ))}
        </ul>
      </>
    ),
  };
}
