import { COMPANY } from "@/shared/config";
import { formatNumber, formatPhone } from "@/shared/lib";
import { formatKoreanAmount } from "../lib/formatKoreanAmount";
import { formatSheetDate } from "../lib/formatSheet";
import type { EstimateDto } from "../model/dto/estimateDto";

// 품명 뒤 회색으로 붙인다. 신제품은 붙이지 않는다
const ITEM_SUFFIX: Record<EstimateDto.ItemType, string> = {
  NEW: "",
  STOCK: "(재고품)",
  USED: "(중고품)",
  CUSTOM: "(주문제작)",
};

interface Props {
  estimate: EstimateDto.Estimate;
  // "○○ 귀하"
  recipient: string;
  // 담당자 연락처. 없으면 이름만 보인다
  staffPhone: string | null;
}

// 고객 견적서: 사내 견적·납품서 종이 모양을 화면 폭에 맞춘다. 인쇄도 같은 내용이다
export default function EstimateSheet({ estimate, recipient, staffPhone }: Props) {
  const customItems = estimate.items
    .filter((item) => item.itemType === "CUSTOM")
    .map((item) => item.itemName);
  const cell =
    "h-[38px] border border-[#222] px-2 max-md:h-auto max-md:px-1.5 max-md:py-[7px] max-md:align-top";

  return (
    <div className="rounded-[4px] border border-[#d0d0d0] bg-white px-4 pt-5 pb-4 md:px-7 md:pt-7 md:pb-[22px]">
      <div className="grid gap-4 md:grid-cols-2 md:gap-7">
        <div className="text-sm">
          <SheetLine label="견적일" value={formatSheetDate(estimate.quotedAt)} />
          {estimate.deliveryDate && (
            <SheetLine label="납품일" value={formatSheetDate(estimate.deliveryDate)} />
          )}
          {estimate.revisedAt && (
            <SheetLine label="견적 수정일" value={formatSheetDate(estimate.revisedAt)} />
          )}
          <p className="mt-3 flex justify-center border-b border-[#222] pb-1.5 text-lg font-bold">
            {recipient}
            <span className="ml-6">귀하</span>
          </p>
        </div>
        <div className="relative text-[13px] leading-[1.8] text-[#333]">
          <div className="text-xl font-extrabold tracking-[6px] text-[#111]">{COMPANY.name}</div>
          <div>
            {COMPANY.business} · 대표 {COMPANY.ceo}
          </div>
          <div>TEL {COMPANY.phone}</div>
          <div
            aria-hidden
            className="absolute top-1 right-0 grid size-14 -rotate-8 place-items-center rounded-full border-2 border-danger text-center text-[10px] leading-[1.1] font-extrabold text-danger opacity-85"
          >
            {COMPANY.name.slice(0, 2)}
            <br />
            {COMPANY.name.slice(2, 4)}
            <br />
            {COMPANY.name.slice(4)}
          </div>
        </div>
      </div>
      <table className="mt-[18px] w-full border-2 border-[#222] text-sm">
        <tbody>
          <tr>
            <th className={`${cell} w-[110px] bg-[#fafafa] text-left font-semibold`}>합계금액</th>
            <td className={`${cell} text-[15px] font-bold`}>
              {formatKoreanAmount(estimate.totalAmount)} (₩{formatNumber(estimate.totalAmount)})
            </td>
          </tr>
        </tbody>
      </table>
      {/* 좁은 화면에서는 세 칸으로 합친다: 품명(번호·규격) · 수량(× 단가) · 금액 */}
      <table className="mt-[18px] w-full border-2 border-[#222] text-sm tabular-nums">
        <thead className="bg-[#fafafa]">
          <tr>
            <th className={`${cell} w-11 font-semibold max-md:hidden`}>No.</th>
            <th className={`${cell} font-semibold`}>품명</th>
            <th className={`${cell} w-[140px] font-semibold max-md:hidden`}>규격</th>
            <th className={`${cell} w-14 font-semibold max-md:w-[92px]`}>수량</th>
            <th className={`${cell} w-[110px] font-semibold max-md:hidden`}>단가</th>
            <th className={`${cell} w-[120px] font-semibold max-md:w-[84px]`}>금액</th>
          </tr>
        </thead>
        <tbody>
          {estimate.items.map((item) => (
            <tr key={item.lineNo}>
              <td className={`${cell} text-center max-md:hidden`}>{item.lineNo}</td>
              <td className={cell}>
                <span className="hidden max-md:inline">{item.lineNo}. </span>
                {item.itemName}{" "}
                {ITEM_SUFFIX[item.itemType] && (
                  <small className="text-[#666]">{ITEM_SUFFIX[item.itemType]}</small>
                )}
                <span className="hidden text-xs text-[#8a8a8a] max-md:block">{item.spec}</span>
              </td>
              <td className={`${cell} text-center max-md:hidden`}>{item.spec}</td>
              <td className={`${cell} text-center max-md:text-right`}>
                {item.quantity}
                <span className="hidden text-xs whitespace-nowrap text-[#8a8a8a] max-md:block">
                  × {formatNumber(item.unitPrice)}
                </span>
              </td>
              <td className={`${cell} text-right max-md:hidden`}>{formatNumber(item.unitPrice)}</td>
              <td className={`${cell} text-right whitespace-nowrap`}>
                {formatNumber(item.amount)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {/* 칸 수가 화면 너비마다 달라 합계 줄을 둘 두고 하나만 보인다 */}
          <tr className="max-md:hidden">
            <th colSpan={4} className={`${cell} bg-[#fafafa] text-left font-semibold`}>
              합　계 <small className="ml-1.5 font-normal text-[#666]">배송·설치 포함</small>
            </th>
            <td colSpan={2} className={`${cell} text-right text-[15px] font-bold`}>
              ₩{formatNumber(estimate.totalAmount)}
            </td>
          </tr>
          <tr className="hidden max-md:table-row">
            <th colSpan={2} className={`${cell} bg-[#fafafa] text-left font-semibold`}>
              합　계 <small className="ml-1.5 font-normal text-[#666]">배송·설치 포함</small>
            </th>
            <td className={`${cell} text-right font-bold whitespace-nowrap`}>
              ₩{formatNumber(estimate.totalAmount)}
            </td>
          </tr>
        </tfoot>
      </table>
      {estimate.staffComment && (
        <div className="mt-3.5 border border-[#222] px-3.5 py-3 text-sm leading-[1.7] whitespace-pre-wrap">
          <b className="block text-[13px]">담당자 의견</b>
          {estimate.staffComment}
        </div>
      )}
      {estimate.hasCustomItem && (
        <p className="mt-2.5 text-[13px] font-semibold text-[#333]">
          ※ 주문제작품({customItems.join(", ")})은 제작 착수 후 단순 변심으로 취소·반품할 수
          없습니다.
        </p>
      )}
      {estimate.staffName && (
        <p className="mt-1.5 text-right text-[13px] text-[#555]">
          담당자 {estimate.staffName}
          {staffPhone && ` · ${formatPhone(staffPhone)}`}
        </p>
      )}
    </div>
  );
}

function SheetLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="mb-2 flex gap-6 border-b border-[#222] pb-1.5">
      <b className="w-14 shrink-0 font-medium whitespace-nowrap max-md:w-20">{label}</b>
      {value}
    </p>
  );
}
