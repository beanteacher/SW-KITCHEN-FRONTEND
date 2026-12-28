import { COMPANY } from "@/shared/config";
import { formatNumber, formatPhone } from "@/shared/lib";
import { formatKoreanAmount } from "../lib/formatKoreanAmount";
import { formatSheetDate } from "../lib/formatSheet";
import { splitPrintPages } from "../lib/splitPrintPages";
import type { EstimateDto } from "../model/dto/estimateDto";

const ITEM_SUFFIX: Record<EstimateDto.ItemType, string> = {
  NEW: "",
  STOCK: "(재고품)",
  USED: "(중고품)",
  CUSTOM: "(주문제작)",
};

// 한 장짜리는 빈 줄을 채워 종이 양식처럼 표 높이를 맞춘다
const FILL_ROWS = 18;

interface Props {
  estimate: EstimateDto.Estimate;
  // "○○ 귀하"
  recipient: string;
  staffPhone: string | null;
}

// 견적서 인쇄: A4 세로 장마다 그린다. 큰 머리는 1장에만, 둘째 장부터 한 줄 머리.
// 합계 줄·담당자 의견·안내는 마지막 장에만, 여러 장이면 장마다 쪽 번호
export default function EstimatePrintSheet({ estimate, recipient, staffPhone }: Props) {
  const pages = splitPrintPages(estimate.items);
  const quotedDate = formatSheetDate(estimate.quotedAt);
  const customItems = estimate.items
    .filter((item) => item.itemType === "CUSTOM")
    .map((item) => item.itemName);
  const cell = "h-[8mm] border border-[#111] px-[2mm]";
  const headCell = `${cell} bg-[#fafafa] font-semibold tracking-[2px]`;

  return pages.map((items, index) => {
    const first = index === 0;
    const last = index === pages.length - 1;
    const blankRows = pages.length === 1 ? Math.max(FILL_ROWS - items.length, 0) : 0;

    return (
      <section
        key={index}
        className={`relative mx-auto my-4 h-[297mm] w-[210mm] overflow-hidden bg-white p-[12mm] leading-[normal] text-[#111] shadow-[0_1px_6px_rgba(0,0,0,.15)] print:m-0 print:shadow-none ${last ? "" : "print:break-after-page"}`}
      >
        {first ? (
          <>
            <SheetHead estimate={estimate} recipient={recipient} quotedDate={quotedDate} />
            <table className="mt-[5mm] w-full border-2 border-[#111] text-[13px]">
              <tbody>
                <tr>
                  <th
                    className={`${cell} w-[26mm] bg-[#fafafa] text-left text-base font-semibold tracking-[4px]`}
                  >
                    합계금액
                  </th>
                  <td className={`${cell} text-[15px] font-bold`}>
                    {formatKoreanAmount(estimate.totalAmount)} (₩
                    {formatNumber(estimate.totalAmount)})
                  </td>
                </tr>
              </tbody>
            </table>
          </>
        ) : (
          <div className="flex justify-between border-b border-[#111] pb-[2mm] text-xs text-[#333]">
            <span>
              <b className="text-[13px] text-[#111]">견적 · 납품서</b> · {recipient} 귀하 · 견적일{" "}
              {quotedDate}
            </span>
            <span>{COMPANY.name}</span>
          </div>
        )}

        <table className="mt-[5mm] w-full table-fixed border-2 border-[#111] text-[13px] tabular-nums">
          <thead>
            <tr>
              <th className={`${headCell} w-[10mm]`}>No.</th>
              <th className={headCell}>품　　명</th>
              <th className={`${headCell} w-[34mm]`}>규　　격</th>
              <th className={`${headCell} w-[14mm]`}>수량</th>
              <th className={`${headCell} w-[28mm]`}>단　가</th>
              <th className={`${headCell} w-[30mm]`}>금　액</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.lineNo}>
                <td className={`${cell} text-center`}>{item.lineNo}</td>
                {/* 품명이 두 줄이 되면 장이 넘치므로 한 줄로 자른다 */}
                <td className={`${cell} truncate`} title={item.itemName}>
                  {item.itemName}{" "}
                  {ITEM_SUFFIX[item.itemType] && (
                    <small className="text-[#555]">{ITEM_SUFFIX[item.itemType]}</small>
                  )}
                </td>
                <td className={`${cell} truncate text-center`}>{item.spec}</td>
                <td className={`${cell} text-center`}>{item.quantity}</td>
                <td className={`${cell} text-right`}>{formatNumber(item.unitPrice)}</td>
                <td className={`${cell} text-right`}>{formatNumber(item.amount)}</td>
              </tr>
            ))}
            {Array.from({ length: blankRows }, (_, blank) => (
              <tr key={`blank-${blank}`} aria-hidden>
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
                <td className={cell} />
              </tr>
            ))}
            {last && (
              <tr>
                <th
                  colSpan={4}
                  className={`${cell} text-left text-[15px] font-semibold tracking-[8px]`}
                >
                  합　계
                </th>
                <td colSpan={2} className={`${cell} text-right text-[15px] font-bold`}>
                  ₩{formatNumber(estimate.totalAmount)}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {last ? (
          <>
            {estimate.staffComment && (
              <div className="mt-[4mm] border border-[#111] p-[3mm] text-[12.5px] leading-[1.7] whitespace-pre-wrap">
                <b className="mb-[1mm] block text-xs">담당자 의견</b>
                {estimate.staffComment}
              </div>
            )}
            {estimate.hasCustomItem && (
              <p className="mt-[3mm] border border-[#111] px-[3mm] py-[2.5mm] text-xs font-semibold">
                ※ 주문제작품({customItems.join(", ")})은 제작 착수 후 단순 변심으로 취소·반품할 수
                없습니다.
              </p>
            )}
            <div className="mt-[4mm] flex justify-between text-xs text-[#333]">
              <span>금액은 배송·설치를 포함한 금액입니다.</span>
              {estimate.staffName && (
                <span>
                  담당자 {estimate.staffName}
                  {staffPhone && ` · ${formatPhone(staffPhone)}`}
                </span>
              )}
            </div>
          </>
        ) : (
          <p className="mt-[2mm] text-right text-[11px] text-[#555]">다음 장에 계속</p>
        )}

        {pages.length > 1 && (
          <p className="absolute inset-x-0 bottom-[4mm] text-center text-[11px] text-[#555]">
            {index + 1} / {pages.length}
          </p>
        )}
      </section>
    );
  });
}

function SheetHead({
  estimate,
  recipient,
  quotedDate,
}: {
  estimate: EstimateDto.Estimate;
  recipient: string;
  quotedDate: string;
}) {
  return (
    <>
      <h1 className="mb-[5mm] text-center text-[26px] font-extrabold tracking-[6px]">
        <span className="inline-block border-b-[3px] border-double border-[#111] px-3 pb-1">
          견적 · 납품서
        </span>
      </h1>
      <div className="grid grid-cols-2 items-start gap-[8mm]">
        <div>
          <HeadLine label="견적일" value={quotedDate} />
          {estimate.deliveryDate && (
            <HeadLine label="납품일" value={formatSheetDate(estimate.deliveryDate)} />
          )}
          {estimate.revisedAt && (
            <HeadLine label="수정일" value={formatSheetDate(estimate.revisedAt)} />
          )}
          <p className="mt-[4mm] flex justify-center gap-[10mm] border-b border-[#111] pb-[1.5mm] text-[19px] font-bold">
            {recipient}
            <span>귀하</span>
          </p>
          <p className="mt-[4mm] text-[13px] text-[#333]">아래와 같이 견적합니다.</p>
        </div>
        <div className="relative text-[13px] leading-[1.75]">
          <div className="text-[15px] tracking-[1px]">등록번호 : {COMPANY.registrationNo}</div>
          <div className="text-[11px] text-[#333]">{COMPANY.business}</div>
          <div className="text-[22px] font-extrabold tracking-[8px]">{COMPANY.name}</div>
          <div className="tracking-[6px]">대표 {COMPANY.ceo}</div>
          <div>{COMPANY.address}</div>
          <div>
            TEL : {COMPANY.phone} · FAX : {COMPANY.fax}
          </div>
          {/* ponytail: 직인은 실제 이미지가 생길 때까지 CSS 로 그린다 */}
          <div
            aria-hidden
            className="absolute top-[16mm] right-[2mm] grid size-[18mm] -rotate-8 place-items-center rounded-full border-2 border-danger text-center text-[11px] leading-[1.1] font-extrabold text-danger opacity-85"
          >
            {COMPANY.name.slice(0, 2)}
            <br />
            {COMPANY.name.slice(2, 4)}
            <br />
            {COMPANY.name.slice(4)}
          </div>
        </div>
      </div>
    </>
  );
}

function HeadLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="mb-[3mm] flex gap-[8mm] border-b border-[#111] pb-[1.5mm] text-sm">
      <b className="w-[18mm] font-medium tracking-[2px]">{label}</b>
      {value}
    </p>
  );
}
