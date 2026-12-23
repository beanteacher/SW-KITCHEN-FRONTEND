"use client";

import Link from "next/link";
import { useMe } from "@/features/auth";
import { CUSTOMER_CENTER } from "@/shared/config";
import { storeButtonClass } from "@/shared/ui";
import { GUIDE_MENU } from "../config/infoMenu";
import InfoSection from "./InfoSection";
import InfoShell from "./InfoShell";

const STEPS = ["견적 요청", "담당자 배정", "견적 완료", "주문 완료"];

// 이용안내. 업무 화면으로 가는 버튼은 로그인한 고객에게만 보이고, 그 밖에는 "로그인 후"를 붙인다
export default function GuidePage() {
  const { data: me } = useMe();
  const isCustomer = me?.role === "CUSTOMER";
  const afterLogin = isCustomer ? "" : "로그인 후 ";

  const action = (href: string, label: string) =>
    isCustomer && (
      <Link href={href} className={storeButtonClass({ variant: "line", size: "sm" })}>
        {label}
      </Link>
    );

  return (
    <InfoShell
      heading="성원종합주방"
      label="회사·이용안내"
      menu={GUIDE_MENU}
      currentHref="/guide"
      title="이용안내"
    >
      <InfoSection
        id="estimate"
        title="견적"
        action={action("/support/estimate/new", "견적 요청")}
        rows={[
          {
            label: "진행 순서",
            value: (
              <ol className="flex flex-wrap gap-x-2">
                {STEPS.map((step, index) => (
                  <li key={step}>
                    {index > 0 && (
                      <span aria-hidden className="mr-2 text-[#6b6b6b]">
                        ›
                      </span>
                    )}
                    {step}
                  </li>
                ))}
              </ol>
            ),
          },
          {
            label: "요청 방법",
            value: `${afterLogin}고객센터의 견적 문의에서 요청할 수 있습니다.`,
          },
          { label: "요청서 수정", value: "담당자 배정 전까지 수정할 수 있습니다." },
          {
            label: "견적 취소",
            value: (
              <>
                <b>견적 완료 전까지</b> 취소할 수 있습니다.
              </>
            ),
          },
          {
            label: "주문제작품",
            value: (
              <>
                제작 착수 후 단순 변심으로 <b>취소·반품할 수 없습니다.</b>
              </>
            ),
          },
        ]}
      />
      <InfoSection
        id="payment"
        title="결제"
        rows={[
          { label: "결제 수단", value: "카드, 계좌 입금" },
          {
            label: "구매안전서비스",
            value:
              "계좌 입금은 구매안전서비스(에스크로)를 선택할 수 있습니다. 입금액은 결제대행사가 보관하며, 상품 수령 후 당사에 지급됩니다.",
          },
          {
            label: "입금 기한",
            value: (
              <ul>
                <li>
                  장바구니 주문은 <b>주문 당일 자정</b>까지입니다.
                </li>
                <li>
                  견적 주문은 주문일을 포함해 <b>7일째 되는 날 자정</b>까지입니다.
                </li>
                <li>미입금 시 자동 취소됩니다.</li>
              </ul>
            ),
          },
        ]}
      />
      <InfoSection
        id="delivery"
        title="배송"
        action={action("/my/order", "주문 내역")}
        rows={[
          {
            label: "배송 방법",
            value: (
              <ul>
                <li>장바구니 주문은 당사 직접 배달 또는 택배로 배송됩니다.</li>
                <li>견적 주문은 당사가 직접 배달합니다.</li>
              </ul>
            ),
          },
          { label: "배송비", value: "별도 배송비가 없습니다." },
          {
            label: "배송 조회",
            value: `${afterLogin}주문 상세에서 배송 상태와 택배 운송장 번호를 확인할 수 있습니다.`,
          },
        ]}
      />
      <InfoSection
        id="return"
        title="청약철회·반품·교환"
        action={action("/my/order", "주문 내역")}
        rows={[
          {
            label: "주문 취소",
            value: (
              <ul>
                <li>
                  <b>배송 준비 완료 전까지</b> 주문 상세에서 전체 취소할 수 있습니다.
                </li>
                <li>주문제작품이 포함된 주문은 결제 후 고객센터로 문의해 주세요.</li>
              </ul>
            ),
          },
          {
            label: "신청 기간",
            value: (
              <ul>
                <li>
                  단순 변심은 배송 완료일로부터 <b>7일 이내</b>입니다.
                </li>
                <li>
                  불량·파손·오배송은 배송 완료일로부터 <b>3개월 이내</b>, 그 사실을 안 날부터{" "}
                  <b>30일 이내</b>입니다.
                </li>
              </ul>
            ),
          },
          {
            label: "신청 방법",
            value: `${afterLogin}주문 상세에서 상품과 수량을 선택해 신청할 수 있습니다. 견적 주문도 같습니다.`,
          },
          {
            label: "주문제작품",
            value: (
              <ul>
                <li>
                  단순 변심 반품·교환은 <b>불가합니다.</b>
                </li>
                <li>불량·파손·오배송은 반품·교환할 수 있습니다.</li>
              </ul>
            ),
          },
          {
            label: "검수",
            value: (
              <ul>
                <li>
                  반품 상품은 <b>도착 후 검수</b>를 거쳐 승인됩니다.
                </li>
                <li>
                  단순 변심은 사용 흔적이나 훼손이 있으면 반품·교환이 <b>거절</b>되며, 왕복 배송비는
                  고객 부담입니다.
                </li>
              </ul>
            ),
          },
          {
            label: "반품 배송비",
            value: (
              <ul>
                <li>
                  단순 변심은 <b>고객 부담</b>입니다.
                </li>
                <li>
                  불량·파손·오배송은 <b>당사 부담</b>입니다.
                </li>
                <li>회수 방법과 일정은 담당자가 연락드려 안내합니다.</li>
              </ul>
            ),
          },
          {
            label: "교환",
            value: "동일 상품·동일 규격으로만 가능합니다. 재고가 없으면 반품으로 안내됩니다.",
          },
          {
            label: "환불",
            value: (
              <ul>
                <li>카드 결제는 결제한 카드로 환불됩니다.</li>
                <li>계좌 입금은 입력한 환불 계좌로 입금됩니다.</li>
                <li>
                  상품을 돌려받은 날(배송 전 취소는 취소한 날)부터 <b>3영업일 이내</b> 환불됩니다.
                </li>
              </ul>
            ),
          },
        ]}
      />
      <InfoSection
        id="as"
        title="A/S 문의"
        action={action("/support/inquiry", "1:1 문의")}
        rows={[
          { label: "문의 방법", value: `${afterLogin}1:1 문의에서 A/S를 선택해 주세요.` },
          {
            label: "접수 범위",
            value:
              "A/S 문의로는 수리·반품·교환이 접수되지 않습니다. 반품·교환은 주문 상세에서 신청해 주세요.",
          },
        ]}
      />
      <p className="mt-12 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-[4px] bg-[#f7f7f7] p-5 text-sm text-[#555]">
        상담 전화
        <a
          href={`tel:${CUSTOMER_CENTER.phone}`}
          className="text-base font-bold text-black tabular-nums"
        >
          {CUSTOMER_CENTER.phone}
        </a>
        <small className="text-[13px] text-[#666]">{CUSTOMER_CENTER.hours}</small>
      </p>
    </InfoShell>
  );
}
