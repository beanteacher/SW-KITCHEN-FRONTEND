import { Suspense } from "react";
import { ArticleManager } from "@/features/article-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminArticlePage() {
  // 탭·페이지를 주소창에서 읽으므로 기다린다
  // 다른 화면에 다녀오면 글쓰기 패널을 닫고 쓰던 내용을 지운다
  return (
    <Suspense>
      <FreshPage>
        <ArticleManager />
      </FreshPage>
    </Suspense>
  );
}
