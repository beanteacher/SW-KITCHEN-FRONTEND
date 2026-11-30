import Link from "next/link";
import type { ReactNode } from "react";
import { formatSpec, type ProductDto, SalesTypeBadge } from "@/entities/product";
import { cn, formatNumber, formatPrice } from "@/shared/lib";
import { AdminTd, AdminTh } from "@/shared/ui/admin";

type Product = ProductDto.AdminSummary;
type Option = ProductDto.AdminSummaryOption;

// 화면마다 다른 칸(맨 앞 고르기, 맨 뒤 관리). 제품마다 한 칸(옵션 줄을 세로로 합침) 또는 옵션 줄마다 한 칸
export interface ProductTableSlot {
  label: string;
  width: number;
  // 머리 칸 내용. 없으면 label 을 쓴다
  header?: ReactNode;
  per: "product" | "option";
  cell: (product: Product, option: Option) => ReactNode;
}

// 모든 화면이 같이 쓰는 칸. 제품 칸만 남는 폭을 받고 나머지는 너비를 고정한다
const COLUMNS: { label: string; width?: number; title?: string }[] = [
  { label: "제품" },
  { label: "대분류", width: 100 },
  { label: "중분류", width: 110 },
  { label: "판매 구분", width: 72 },
  { label: "상품 코드", width: 130 },
  { label: "제조사 모델명", width: 120 },
  // 가장 긴 규격(1260*800*1900)도 한 줄에 들어가는 폭
  { label: "규격", width: 136, title: "가로*깊이*높이 (mm)" },
  { label: "판매가", width: 104 },
  { label: "재고", width: 56, title: "창고에 있는 수량" },
  { label: "예약", width: 56, title: "주문·견적에 묶여 아직 나가지 않은 수량" },
  { label: "판매 가능", width: 76, title: "재고 − 예약. 고객 화면에 보이는 수량" },
];
// 제품 칸이 이보다 좁아지지 않는다
const PRODUCT_MIN = 130;

const NUM = "text-right tabular-nums whitespace-nowrap";
const CODE = "font-mono text-xs";
const MUTED = <span className="text-faint">—</span>;

function QtyCells({ option }: { option: Option }) {
  // 신제품은 재고를 세지 않는다
  if (option.stockQty == null) {
    return (
      <>
        <AdminTd>{MUTED}</AdminTd>
        <AdminTd>{MUTED}</AdminTd>
        {/* 옵션 둘째 줄부터는 이 칸이 줄 끝이라도 오른쪽에 합친 관리 칸이 붙어 있다 */}
        <AdminTd className="last:border-r">{MUTED}</AdminTd>
      </>
    );
  }
  const reserved = option.reservedQty ?? 0;
  const visible = option.visibleQty ?? 0;
  return (
    <>
      <AdminTd className={NUM}>{formatNumber(option.stockQty)}</AdminTd>
      <AdminTd className={cn(NUM, reserved ? "font-semibold text-[#b26200]" : "text-faint")}>
        {formatNumber(reserved)}
      </AdminTd>
      <AdminTd
        className={cn(
          NUM,
          "font-semibold last:border-r",
          visible ? "text-[#2357c6]" : "text-admin-error",
        )}
      >
        {visible ? formatNumber(visible) : "품절"}
      </AdminTd>
    </>
  );
}

interface RowProps {
  product: Product;
  pickSlot?: ProductTableSlot;
  manageSlot?: ProductTableSlot;
  nameHref?: (product: Product) => string;
  isPicked?: (product: Product, option: Option) => boolean;
}

// 제품 하나를 옵션 수만큼의 줄로 그린다. 제품 칸들은 세로로 합친다
function ProductRows({ product, pickSlot, manageSlot, nameHref, isPicked }: RowProps) {
  const options = product.options ?? [];
  const span = options.length;
  const [big, mid] = (product.categoryName ?? "").split(" > ");

  const slotCell = (slot: ProductTableSlot | undefined, option: Option, index: number) => {
    if (!slot) return null;
    if (slot.per === "option") return <AdminTd>{slot.cell(product, option)}</AdminTd>;
    return index === 0 && <AdminTd rowSpan={span}>{slot.cell(product, option)}</AdminTd>;
  };

  return options.map((option, index) => (
    <tr
      key={option.id}
      className={cn(
        index === 0 && "[&>td]:border-t [&>td]:border-t-admin-line",
        isPicked?.(product, option) && "[&>td]:bg-[#f6f8fb]",
      )}
    >
      {slotCell(pickSlot, option, index)}
      {index === 0 && (
        <>
          <AdminTd rowSpan={span} className="text-left">
            {nameHref ? (
              <Link
                href={nameHref(product)}
                className="block text-[13px] font-medium hover:underline"
              >
                {product.name}
              </Link>
            ) : (
              <b className="block text-[13px] font-medium">{product.name}</b>
            )}
            <span className="text-xs text-admin-muted">
              {product.manufacturer} · #{product.id}
            </span>
          </AdminTd>
          <AdminTd rowSpan={span}>{big}</AdminTd>
          <AdminTd rowSpan={span}>{mid}</AdminTd>
          <AdminTd rowSpan={span}>
            {product.salesType && <SalesTypeBadge salesType={product.salesType} variant="admin" />}
          </AdminTd>
        </>
      )}
      <AdminTd className={CODE}>{option.productCode}</AdminTd>
      <AdminTd className={CODE}>{option.modelName || MUTED}</AdminTd>
      <AdminTd className={cn(CODE, "whitespace-nowrap")}>{formatSpec(option)}</AdminTd>
      <AdminTd className={NUM}>{formatPrice(option.salePrice ?? 0)}</AdminTd>
      <QtyCells option={option} />
      {slotCell(manageSlot, option, index)}
    </tr>
  ));
}

interface Props {
  products: Product[];
  // 맨 앞 고르기 칸 (제품 관리 목록은 제품마다, 견적 품목 추가는 상품 코드마다)
  pickSlot?: ProductTableSlot;
  // 맨 뒤 관리 칸 (제품 관리 목록은 [수정], 견적 품목 추가는 [추가]). 없으면 칸을 뺀다
  manageSlot?: ProductTableSlot;
  // 있으면 제품명이 링크가 된다
  nameHref?: (product: Product) => string;
  // 고른 줄은 연한 파랑 바탕
  isPicked?: (product: Product, option: Option) => boolean;
}

// 관리 화면 제품 표. 제품 관리 목록·분류의 제품 패널·견적 품목 추가 패널이 같이 쓰고, 고르기·관리 칸만 화면마다 넣는다
// 표는 줄어들지 않는다 (관리 화면은 좁으면 페이지·패널 전체가 스크롤된다)
export default function ProductListTable({
  products,
  pickSlot,
  manageSlot,
  nameHref,
  isPicked,
}: Props) {
  const columns = [
    ...(pickSlot ? [pickSlot] : []),
    ...COLUMNS,
    ...(manageSlot ? [manageSlot] : []),
  ];
  const minWidth = columns.reduce((sum, column) => sum + (column.width ?? PRODUCT_MIN), 0);

  return (
    <div className="border border-t-2 border-admin-line border-t-ink bg-white">
      <table
        className="w-full table-fixed border-collapse leading-[18px] [&_tbody>tr:first-child>td]:border-t-0"
        style={{ minWidth }}
      >
        <colgroup>
          {columns.map(({ label, width }) => (
            <col key={label} style={{ width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <AdminTh key={column.label} title={"title" in column ? column.title : undefined}>
                {"header" in column && column.header !== undefined ? column.header : column.label}
              </AdminTh>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRows
              key={product.id}
              product={product}
              pickSlot={pickSlot}
              manageSlot={manageSlot}
              nameHref={nameHref}
              isPicked={isPicked}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
