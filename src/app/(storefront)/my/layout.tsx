import type { ReactNode } from "react";
import { MyPageTabs } from "@/features/my-page";
import { PageTitle } from "@/shared/ui";

// 마이페이지 틀: 가운데 860px(좁으면 좌우 20px 만 남긴다) + 제목 + 탭
export default function MyPageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[860px] px-5 pt-10 pb-20">
      <div className="mb-[18px]">
        <PageTitle title="마이페이지" />
      </div>
      <MyPageTabs />
      {children}
    </div>
  );
}
