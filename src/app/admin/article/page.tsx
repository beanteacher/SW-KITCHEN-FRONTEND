import { Suspense } from "react";
import { ArticleManager } from "@/features/article-admin";

export default function AdminArticlePage() {
  // 탭·페이지를 주소창에서 읽으므로 기다린다
  return (
    <Suspense>
      <ArticleManager />
    </Suspense>
  );
}
