"use client";

import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BrandLogo } from "@/shared/ui";
import { useAdminAuthGuard } from "../model/useAdminAuthGuard";
import AccountInfo from "./AccountInfo";
import AdminMenu from "./AdminMenu";
import AdminMenuWithPath from "./AdminMenuWithPath";
import StaffOnly from "./StaffOnly";

interface Props {
  children: ReactNode;
}

// 관리 화면 틀: 검정 위 띠 56px + 왼쪽 메뉴 200px + 회색 본문
// 화면 너비와 상관없이 1440px 화면의 배치 그대로 둔다. 어떤 칸도 줄어들지 않고, 화면이 좁으면 페이지 전체가 스크롤된다
export default function AdminShell({ children }: Props) {
  useAdminAuthGuard();

  return (
    <StaffOnly>
      <div className="flex min-h-screen w-fit min-w-[max(1440px,100%)] flex-col text-[13px]">
        <header className="flex h-14 shrink-0 items-center justify-between bg-ink px-5 text-white">
          <Link href="/admin" className="flex items-center text-[17px] font-bold">
            <BrandLogo height={22} />
            <small className="ml-2 text-[13px] font-normal text-white/60">관리</small>
          </Link>
          <AccountInfo />
        </header>
        <div className="flex flex-1">
          <aside className="w-[200px] shrink-0 border-r border-admin-line bg-white py-4">
            <Suspense fallback={<AdminMenu />}>
              <AdminMenuWithPath />
            </Suspense>
          </aside>
          <main className="flex-1 bg-admin-bg px-6 pt-5 pb-[60px]">{children}</main>
        </div>
      </div>
    </StaffOnly>
  );
}
