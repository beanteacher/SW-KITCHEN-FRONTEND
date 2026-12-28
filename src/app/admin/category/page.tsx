import { Suspense } from "react";
import { CategoryAdmin } from "@/widgets/category-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminCategoriesPage() {
  // 다른 화면에 다녀오면 열어 둔 창을 닫는다
  return (
    // 고른 대분류(?big=)를 주소창에서 읽으므로 그 부분만 기다린다
    <Suspense>
      <FreshPage>
        <CategoryAdmin />
      </FreshPage>
    </Suspense>
  );
}
