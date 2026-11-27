import { Suspense, type ReactNode } from "react";
import SupportMenu from "./SupportMenu";
import SupportMenuWithPath from "./SupportMenuWithPath";

// 고객센터 틀: 제품 목록과 같은 1440 + 왼쪽 220 메뉴. 견적 문의·요청·상세·접수 완료가 모두 이 안에 있다
export default function SupportShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-5 pt-4 pb-20 lg:grid-cols-[220px_minmax(0,1fr)]">
      <Suspense fallback={<SupportMenu />}>
        <SupportMenuWithPath />
      </Suspense>
      {/* 고객센터 화면은 브라우저 기본 줄 높이를 쓴다 */}
      <div className="min-w-0 pt-6 leading-[normal]">{children}</div>
    </div>
  );
}
