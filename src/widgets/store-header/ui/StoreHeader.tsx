import { Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { BrandLogo } from "@/shared/ui";
import HeaderAuth from "./HeaderAuth";
import HeaderCartLink, { HeaderCartLinkWithPath } from "./HeaderCartLink";
import StoreNav from "./StoreNav";
import StoreNavWithPath from "./StoreNavWithPath";

// 메뉴 줄 → 로고 줄 → 검색창 줄. 화면 전체 너비에 좌우 16px 만 띄운다
export default function StoreHeader() {
  return (
    <header className="bg-ink text-white">
      <div className="flex h-14 items-center justify-between pr-2.5 pl-4">
        {/* 주소를 읽는 부분만 따로 기다리게 해서 머리글 나머지는 바로 그린다 */}
        <Suspense fallback={<StoreNav />}>
          <StoreNavWithPath />
        </Suspense>
        <div className="flex h-full items-center">
          {/* 주소를 읽어 굵게 할지 정하므로 따로 기다린다. 기다리는 동안은 굵지 않은 링크 */}
          <Suspense fallback={<HeaderCartLink pathname={null} />}>
            <HeaderCartLinkWithPath />
          </Suspense>
          <HeaderAuth />
        </div>
      </div>
      <div className="px-4 pb-3">
        <Link href="/" className="flex h-[52px] w-fit items-center">
          <BrandLogo height={26} />
        </Link>
        {/* 엔터를 누르면 /search?keyword=… 로 간다. 빈 값과 50자 넘는 값은 브라우저가 막는다 */}
        <form action="/search" role="search" className="relative w-full">
          <input
            type="search"
            name="keyword"
            required
            maxLength={50}
            pattern=".*\S.*"
            title="검색어를 입력해 주세요."
            aria-label="검색어"
            placeholder="제품명, 상품 코드, 제조사로 검색"
            className="h-9 w-full rounded-[4px] bg-white pr-10 pl-2 text-sm text-black outline-none placeholder:text-placeholder focus-visible:ring-2 focus-visible:ring-white/40"
          />
          <button
            type="submit"
            aria-label="검색"
            className="absolute top-0.5 right-0.5 grid size-8 place-items-center text-[#5a5a5a]"
          >
            <Search className="size-[18px]" strokeWidth={1.8} aria-hidden />
          </button>
        </form>
      </div>
    </header>
  );
}
