import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import FocusHashSection from "./FocusHashSection";

interface MenuItem {
  label: string;
  href: string;
  // 화면 안 구역. 주소 끝 #id 로 옮긴다
  sections?: { id: string; label: string }[];
}

interface Props {
  // 왼쪽 메뉴 제목
  heading: string;
  label: string;
  menu: MenuItem[];
  currentHref: string;
  title: string;
  children: ReactNode;
}

// 바닥글에서 여는 읽기 화면의 틀: 고객센터와 같은 1440 + 왼쪽 220 메뉴, 본문은 최대 900
// 좁은 화면은 메뉴가 위로 올라가 첫 줄에 화면, 둘째 줄에 지금 화면의 구역을 둔다
export default function InfoShell({ heading, label, menu, currentHref, title, children }: Props) {
  return (
    <div className="mx-auto grid max-w-[1440px] px-5 pt-4 pb-20 leading-[normal] lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
      <nav aria-label={label} className="lg:sticky lg:top-4 lg:self-start">
        <b className="hidden pt-1 pb-2 text-2xl font-bold lg:block">{heading}</b>
        <ul className="flex flex-wrap gap-x-5 border-b border-[#ebebeb] lg:block lg:border-0">
          {menu.map((item, index) => {
            const current = item.href === currentHref;
            return (
              <li
                key={item.href}
                className={cn("contents lg:block", index > 0 && "lg:border-t lg:border-[#f0f0f0]")}
              >
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className="block py-3 text-[15px] text-[#555] hover:text-black aria-[current=page]:font-bold aria-[current=page]:text-black"
                >
                  {item.label}
                </Link>
                {item.sections && (
                  <ul
                    className={cn(
                      "order-1 basis-full flex-wrap gap-x-4 border-t border-[#ebebeb] lg:block lg:border-0 lg:pb-2 lg:pl-3",
                      current ? "flex" : "hidden",
                    )}
                  >
                    {item.sections.map((section) => {
                      const className = "block py-3 text-sm text-[#555] hover:text-black lg:py-2";
                      return (
                        <li key={section.id}>
                          {/* 같은 화면이면 브라우저가 구역 제목으로 옮기고 초점을 둔다 */}
                          {current ? (
                            <a href={`#${section.id}`} className={className}>
                              {section.label}
                            </a>
                          ) : (
                            <Link href={`${item.href}#${section.id}`} className={className}>
                              {section.label}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="max-w-[900px] min-w-0 pt-6 break-keep wrap-anywhere">
        <h1 className="text-[22px] leading-[1.4] font-bold">{title}</h1>
        {children}
      </div>
      <FocusHashSection />
    </div>
  );
}
