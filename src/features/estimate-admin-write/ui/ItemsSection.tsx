"use client";

import { useState } from "react";
import { Controller, useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { SalesTypeBadge } from "@/entities/product";
import { cn, formatNumber, toast } from "@/shared/lib";
import {
  AdminButton,
  AdminDigitsInput,
  AdminFieldError,
  AdminInput,
  AdminSidePanel,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { toCatalogItem } from "../lib/catalogItem";
import { lineAmount, totalAmount } from "../lib/itemAmount";
import type { RenderProductPicker } from "../model/productPicker";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import CustomItemDialog from "./CustomItemDialog";
import WriteSection from "./WriteSection";

type FormValues = EstimateWriteSchema.FormValues;

const COLUMNS = [
  { label: "No.", width: 44 },
  { label: "구분", width: 84 },
  { label: "품명 · 상품 코드", width: undefined },
  { label: "규격", width: 150 },
  { label: "수량", width: 80 },
  { label: "단가", width: 130 },
  { label: "금액", width: 120 },
  { label: "판매 가능", width: 76, title: "지금 고객이 살 수 있는 수량" },
  { label: "관리", width: 64 },
];

const NUM = "text-right tabular-nums whitespace-nowrap";
const DASH = <span className="text-admin-muted">-</span>;

function ItemTypeTag({ itemType }: { itemType: EstimateWriteSchema.ItemValues["itemType"] }) {
  if (itemType !== "CUSTOM") return <SalesTypeBadge salesType={itemType} variant="admin" />;
  // 주문제작품은 제품이 아니라서 갈색 점선 도장
  return (
    <span className="inline-flex h-5 items-center border-[1.5px] border-dashed border-[#8a4b00] px-1.5 text-xs font-bold tracking-[0.5px] text-[#8a4b00]">
      주문제작
    </span>
  );
}

interface Props {
  readOnly: boolean;
  // [제품에서 추가] 패널 안의 제품 목록
  renderProductPicker: RenderProductPicker;
  // [견적 완료] 때 수량이 모자랐던 줄(줄 key) → 남은 수량
  shortByKey: Record<string, number>;
}

// 품목 표: 넣은 순서대로 보인다 ([견적 완료] 때 서버가 품명·규격순으로 정렬해 저장한다)
export default function ItemsSection({ readOnly, renderProductPicker, shortByKey }: Props) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<FormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "items", keyName: "fieldKey" });
  const items = useWatch({ control, name: "items" }) ?? [];
  const [customOpen, setCustomOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const addedOptionIds = new Set(
    items.flatMap((item) => (item.productOptionId ? [item.productOptionId] : [])),
  );
  const columns = readOnly ? COLUMNS.filter((column) => column.label !== "관리") : COLUMNS;
  const lineError = (index: number) => {
    const line = errors.items?.[index];
    return (
      line?.quantity?.message ??
      line?.itemName?.message ??
      line?.spec?.message ??
      line?.unitPrice?.message
    );
  };

  return (
    <WriteSection
      title="품목"
      note={`${fields.length}줄`}
      action={
        !readOnly && (
          <>
            <AdminButton size="compact" onClick={() => setPickerOpen(true)}>
              + 제품에서 추가
            </AdminButton>
            <AdminButton size="compact" variant="outline" onClick={() => setCustomOpen(true)}>
              + 직접 입력 (주문제작)
            </AdminButton>
          </>
        )
      }
    >
      <AdminTable>
        <table className="w-full min-w-[1000px] table-fixed border-collapse leading-[18px]">
          <colgroup>
            {columns.map(({ label, width }) => (
              <col key={label} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {columns.map(({ label, title }) => (
                <AdminTh key={label} title={title} className="h-[34px]">
                  {label}
                </AdminTh>
              ))}
            </tr>
          </thead>
          <tbody>
            {fields.length === 0 && (
              <tr>
                <AdminTd colSpan={columns.length} className="py-10 text-admin-sub">
                  {readOnly
                    ? "품목이 없습니다."
                    : "품목이 없습니다. [+ 제품에서 추가] 또는 [+ 직접 입력 (주문제작)]으로 넣어 주세요."}
                </AdminTd>
              </tr>
            )}
            {fields.map((field, index) => {
              const item = items[index] ?? field;
              const custom = item.itemType === "CUSTOM";
              const message = lineError(index);
              return [
                <tr key={field.fieldKey} className={cn("h-10", message && "[&>td]:bg-[#fff5f5]")}>
                  <AdminTd>{index + 1}</AdminTd>
                  <AdminTd>
                    <ItemTypeTag itemType={item.itemType} />
                  </AdminTd>
                  <AdminTd className="text-left">
                    {custom && !readOnly ? (
                      <AdminInput
                        size="xs"
                        maxLength={100}
                        aria-label={`${index + 1}번 품명`}
                        aria-invalid={Boolean(errors.items?.[index]?.itemName)}
                        {...register(`items.${index}.itemName`)}
                      />
                    ) : (
                      <>
                        <span className="block">{item.itemName}</span>
                        {item.productCode && (
                          <small className="font-mono text-xs text-admin-muted">
                            {item.productCode}
                          </small>
                        )}
                      </>
                    )}
                  </AdminTd>
                  <AdminTd className="font-mono text-xs whitespace-nowrap">
                    {custom && !readOnly ? (
                      <AdminInput
                        size="xs"
                        maxLength={50}
                        aria-label={`${index + 1}번 규격`}
                        aria-invalid={Boolean(errors.items?.[index]?.spec)}
                        {...register(`items.${index}.spec`)}
                      />
                    ) : (
                      item.spec
                    )}
                  </AdminTd>
                  <AdminTd>
                    {readOnly ? (
                      <span className={NUM}>{item.quantity}</span>
                    ) : (
                      <Controller
                        control={control}
                        name={`items.${index}.quantity`}
                        render={({ field: qty, fieldState }) => (
                          <AdminDigitsInput
                            {...qty}
                            size="xs"
                            maxLength={3}
                            aria-label={`${index + 1}번 수량`}
                            aria-invalid={Boolean(fieldState.error)}
                            className="w-[60px]"
                          />
                        )}
                      />
                    )}
                  </AdminTd>
                  <AdminTd className={NUM}>
                    {custom && !readOnly ? (
                      <Controller
                        control={control}
                        name={`items.${index}.unitPrice`}
                        render={({ field: price, fieldState }) => (
                          <AdminDigitsInput
                            {...price}
                            size="xs"
                            money
                            maxLength={11}
                            aria-label={`${index + 1}번 단가`}
                            aria-invalid={Boolean(fieldState.error)}
                          />
                        )}
                      />
                    ) : (
                      formatNumber(Number(item.unitPrice))
                    )}
                  </AdminTd>
                  <AdminTd className={NUM}>{formatNumber(lineAmount(item))}</AdminTd>
                  <AdminTd className={NUM}>
                    {/* 수량이 모자라 막힌 줄은 고칠 때까지 남은 수량을 빨갛게 */}
                    {item.key in shortByKey && errors.items?.[index]?.quantity ? (
                      <span className="font-semibold text-admin-error">
                        남은 {shortByKey[item.key]}
                      </span>
                    ) : item.visibleQty == null ? (
                      DASH
                    ) : (
                      <span
                        className={cn(
                          "font-semibold",
                          item.visibleQty ? "text-[#2357c6]" : "text-admin-error",
                        )}
                      >
                        {item.visibleQty || "품절"}
                      </span>
                    )}
                  </AdminTd>
                  {!readOnly && (
                    <AdminTd>
                      <AdminButton
                        size="icon"
                        variant="outline"
                        aria-label={`${index + 1}번 ${item.itemName || "품목"} 빼기`}
                        onClick={() => remove(index)}
                      >
                        ✕
                      </AdminButton>
                    </AdminTd>
                  )}
                </tr>,
                message && (
                  <tr key={`${field.fieldKey}-error`} className="[&>td]:bg-[#fff5f5]">
                    <AdminTd colSpan={columns.length} className="text-left">
                      <AdminFieldError>
                        {index + 1}번 {item.itemName}: {message}
                      </AdminFieldError>
                    </AdminTd>
                  </tr>
                ),
              ];
            })}
          </tbody>
          <tfoot>
            <tr className="h-11 bg-[#fafafa] text-sm font-bold">
              <AdminTd colSpan={6} className="text-left">
                합계
                {!readOnly && (
                  <>
                    {" "}
                    <span className="text-xs font-normal text-admin-muted">
                      배송·설치 포함 · 카탈로그 품목 단가는 처음 넣어 견적 완료할 때 판매가로
                      고정됩니다
                    </span>
                  </>
                )}
              </AdminTd>
              <AdminTd className={NUM}>{formatNumber(totalAmount(items))}</AdminTd>
              <AdminTd colSpan={columns.length - 7} />
            </tr>
          </tfoot>
        </table>
      </AdminTable>
      {errors.items?.root?.message || errors.items?.message ? (
        <AdminFieldError>{errors.items?.root?.message ?? errors.items?.message}</AdminFieldError>
      ) : null}
      {!readOnly && (
        <p className="mt-1 text-xs text-admin-muted">
          재고품·중고품은 [견적 완료] 때 이 수량만큼 잡아 둡니다. 신제품·주문제작은 잡지 않습니다.
          &quot;판매 가능&quot;은 지금 고객이 살 수 있는 수량입니다.
        </p>
      )}
      {!readOnly && (
        <AdminSidePanel
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          title="제품에서 추가"
          description="상품 코드를 골라 [선택 추가]를 누르거나 줄의 [추가]를 누르면 품목 맨 아래에 1개씩 들어갑니다. 패널은 닫히지 않아 이어서 추가할 수 있습니다."
        >
          {renderProductPicker({
            addedOptionIds,
            onAdd: (picked) => {
              append(picked.map(({ product, option }) => toCatalogItem(product, option)));
              toast(
                picked.length > 1
                  ? `품목 ${picked.length}개를 추가했습니다.`
                  : "품목에 추가했습니다.",
              );
            },
          })}
        </AdminSidePanel>
      )}
      {!readOnly && (
        <CustomItemDialog
          open={customOpen}
          onClose={() => setCustomOpen(false)}
          onAdd={(item) => {
            append(item);
            setCustomOpen(false);
            toast("주문제작 품목을 추가했습니다.");
          }}
        />
      )}
    </WriteSection>
  );
}
