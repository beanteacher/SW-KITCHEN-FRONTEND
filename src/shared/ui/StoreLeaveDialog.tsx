"use client";

import { cn, type useLeaveGuard } from "@/shared/lib";
import Dialog from "./Dialog";
import { storeButtonClass } from "./StoreButton";

interface Props {
  guard: ReturnType<typeof useLeaveGuard>;
}

// 고객 화면에서 쓰던 글을 두고 떠날 때 묻는 창 (견적 요청·문의 작성)
export default function StoreLeaveDialog({ guard }: Props) {
  return (
    <Dialog
      variant="store"
      open={guard.pendingHref !== null}
      onClose={guard.stay}
      title="작성을 그만둘까요?"
      actions={
        <>
          <button
            type="button"
            onClick={guard.stay}
            className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
          >
            계속 작성
          </button>
          <button
            type="button"
            onClick={guard.leave}
            className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
          >
            나가기
          </button>
        </>
      }
    >
      입력한 내용은 저장되지 않습니다.
    </Dialog>
  );
}
