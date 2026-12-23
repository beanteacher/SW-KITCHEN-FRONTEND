import Link from "next/link";
import { COMPANY, CUSTOMER_CENTER } from "@/shared/config";
import { cn } from "@/shared/lib";

const LINKS = [
  { label: "회사소개", href: "/about" },
  { label: "사업자 정보", href: "/about#business" },
  { label: "이용안내", href: "/guide" },
  { label: "이용약관", href: "/terms" },
  { label: "개인정보 처리방침", href: "/privacy" },
];

export default function StoreFooter() {
  return (
    <footer className="mt-20 border-t border-[#ebebeb] bg-white text-xs leading-[1.7] text-[#666]">
      <div className="mx-auto max-w-[1440px] px-5 py-6">
        <nav aria-label="사이트 안내" className="mb-1 flex flex-wrap gap-x-5">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "py-2 text-[13px] font-semibold text-[#333] underline-offset-3 hover:underline",
                // 개인정보 처리방침은 다른 링크와 구분되게 보여야 한다
                link.href === "/privacy" && "font-extrabold text-black",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <p>
          <strong className="font-bold">{COMPANY.name}</strong> · 대표자 {COMPANY.ceo} ·
          사업자등록번호 {COMPANY.registrationNo} · 통신판매업 신고 {COMPANY.mailOrderNo}
        </p>
        <p>
          주소 {COMPANY.storeAddress} · 고객센터 {CUSTOMER_CENTER.phone} ({CUSTOMER_CENTER.hours})
        </p>
      </div>
    </footer>
  );
}
