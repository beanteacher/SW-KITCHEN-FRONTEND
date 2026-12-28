import Link from "next/link";
import { Suspense } from "react";
import { ProductListManager } from "@/features/product-admin-list";
import { AdminPageHeader, adminButtonClass } from "@/shared/ui/admin";
import { FreshPage } from "@/shared/ui";

export default function AdminProductsPage() {
  // 다른 화면에 다녀오면 제품 선택을 푼다
  return (
    <>
      <AdminPageHeader
        title="제품 관리"
        action={
          <Link href="/admin/product/new" className={adminButtonClass()}>
            + 제품 등록
          </Link>
        }
      />
      {/* 검색 조건을 주소창에서 읽으므로 목록 부분만 기다린다 */}
      <Suspense>
        <FreshPage>
          <ProductListManager />
        </FreshPage>
      </Suspense>
    </>
  );
}
