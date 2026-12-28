"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { cartKeys, formatCartSpec, PriceSummary, summarize, type CartDto } from "@/entities/cart";
import {
  deliveryAddressKeys,
  MAX_DELIVERY_ADDRESSES,
  type DeliveryAddressDto,
} from "@/entities/delivery-address";
import { estimateKeys, type EstimateDto } from "@/entities/estimate";
import { OrderApi, orderKeys, type OrderDto } from "@/entities/order";
import { SALES_TYPE_LABEL } from "@/entities/product";
import {
  applyServerFieldErrors,
  cn,
  formatPhone,
  formatPrice,
  openPostcode,
  requestPayment,
  todayIso,
  formatStoreDay,
  useLeaveGuard,
} from "@/shared/lib";
import { StoreLeaveDialog, StoreFieldMessage, storeFormInputClass } from "@/shared/ui";
import { toCheckoutError } from "../lib/checkoutError";
import { depositDueDate } from "../lib/depositDue";
import { CheckoutSchema } from "../model/schema/checkoutSchema";
import AddressChangeDialog, { DefaultBadge } from "./AddressChangeDialog";
import CheckoutBlockDialog, { type BlockNotice } from "./CheckoutBlockDialog";

type FormValues = CheckoutSchema.FormValues;

export type CheckoutTarget =
  { kind: "cart"; items: CartDto.Item[] } | { kind: "estimate"; detail: EstimateDto.Detail };

interface Props {
  target: CheckoutTarget;
  member: { name: string; phone: string };
  addresses: DeliveryAddressDto.Summary[];
}

const ITEM_TYPE_NAME: Record<string, string> = { ...SALES_TYPE_LABEL, CUSTOM: "주문제작" };

// 주문서. 장바구니 주문과 견적 주문이 같은 틀이고 주문 상품 묶음만 다르다
export default function CheckoutForm({ target, member, addresses }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const estimate = target.kind === "estimate" ? target.detail : null;
  const sheet = estimate?.request;
  const hasCustom = estimate?.estimate?.items.some((item) => item.itemType === "CUSTOM") ?? false;
  const defaultAddress = addresses.find((address) => address.isDefault) ?? null;
  // 고른 저장 배송지. 없으면 입력 칸을 쓴다 (견적 주문은 설치 주소로 채운 입력 칸이 처음)
  const [chosen, setChosen] = useState<DeliveryAddressDto.Summary | null>(
    estimate ? null : defaultAddress,
  );
  const [changeOpen, setChangeOpen] = useState(false);
  const [notice, setNotice] = useState<BlockNotice | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const blankInput = {
    recipientName: member.name,
    recipientPhone: member.phone,
    zipCode: sheet?.zipCode ?? "",
    address: sheet?.address ?? "",
    addressDetail: sheet?.addressDetail ?? "",
  };
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    setError,
    reset,
    watch,
    getValues,
    formState: { errors, dirtyFields },
  } = useForm<FormValues>({
    resolver: zodResolver(CheckoutSchema.FormSchema),
    defaultValues: {
      ...(chosen ? fromAddress(chosen) : blankInput),
      deliveryRequest: "",
      paymentMethod: "CARD",
      escrow: false,
      customAgreed: !hasCustom,
      save: false,
      saveLabel: "",
      saveAsDefault: false,
    },
  });
  const basedOn = estimate?.estimate?.revisedAt ?? estimate?.estimate?.quotedAt ?? "";
  // 견적이 바뀌면 주문제작 동의를 다시 받는다
  useEffect(() => {
    setValue("customAgreed", !hasCustom);
  }, [basedOn, hasCustom, setValue]);
  const paymentMethod = watch("paymentMethod");
  const save = watch("save");
  // 배송지를 바꿀 때 reset 으로 유지한 요청 사항도 고객이 직접 입력한 값이다.
  const request = watch("deliveryRequest");
  const edited = Boolean(
    request ||
    (!chosen &&
      (dirtyFields.recipientName ||
        dirtyFields.recipientPhone ||
        dirtyFields.zipCode ||
        dirtyFields.address ||
        dirtyFields.addressDetail ||
        (save && dirtyFields.saveLabel))),
  );
  const guard = useLeaveGuard(edited && !paying && notice?.kind !== "slow");
  const full = addresses.length >= MAX_DELIVERY_ADDRESSES;

  // 주문 상품 줄과 금액 칸
  const rows =
    target.kind === "cart"
      ? target.items.map((item) => ({
          key: item.productOptionId,
          name: item.productName,
          kind: SALES_TYPE_LABEL[item.salesType],
          spec: formatCartSpec(item.spec),
          quantity: item.quantity,
          listPrice: item.listPrice,
          salePrice: item.salePrice,
          custom: false,
        }))
      : (estimate?.estimate?.items ?? []).map((item) => ({
          key: item.lineNo,
          name: item.itemName,
          kind: item.itemType === "NEW" ? null : ITEM_TYPE_NAME[item.itemType],
          spec: item.spec,
          quantity: item.quantity,
          listPrice: item.unitPrice,
          salePrice: item.unitPrice,
          custom: item.itemType === "CUSTOM",
        }));
  const summary = summarize(rows);

  const pickAddress = (address: DeliveryAddressDto.Summary) => {
    setChosen(address);
    reset({ ...getValues(), ...fromAddress(address), save: false, saveLabel: "" });
    setChangeOpen(false);
  };
  const startNewInput = () => {
    setChosen(null);
    reset({
      ...getValues(),
      recipientName: member.name,
      recipientPhone: member.phone,
      zipCode: "",
      address: "",
      addressDetail: "",
    });
    setChangeOpen(false);
  };

  const findAddress = () =>
    openPostcode((result) => {
      const options = { shouldDirty: true, shouldValidate: true };
      setValue("zipCode", result.zonecode, options);
      setValue(
        "address",
        result.userSelectedType === "J" ? result.jibunAddress : result.roadAddress,
        options,
      );
      setFocus("addressDetail");
    }).catch(() =>
      setError("zipCode", { message: "주소 검색을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요." }),
    );

  const showError = (error: unknown, confirming: boolean) => {
    const result = toCheckoutError(error, confirming);
    switch (result.kind) {
      case "fields":
        if (applyServerFieldErrors(error, setError) === 0) setPayError("입력값을 확인해 주세요.");
        return;
      case "short":
        setNotice({
          kind: "short",
          lines: result.lines.map((line) => ({
            name: rows[line.index]?.name ?? "",
            note: line.note,
          })),
        });
        return;
      case "priceChanged":
        // 장바구니를 다시 읽어 바뀐 가격이 보이게 한다
        queryClient.invalidateQueries({ queryKey: cartKeys.all });
        setNotice({ kind: "priceChanged" });
        return;
      case "estimateChanged":
        queryClient.invalidateQueries({ queryKey: estimateKeys.all });
        setNotice({ kind: "estimateChanged", estimateId: estimate?.id ?? 0 });
        return;
      case "notCompleted":
        setPayError(
          "결제가 완료되지 않았습니다. 카드사 결제 창의 안내를 확인하고 다시 결제해 주세요.",
        );
        return;
      case "paymentCanceled":
        setNotice({ kind: "paymentCanceled", message: result.message });
        return;
      case "slow":
        setNotice({ kind: "slow" });
        return;
      case "other":
        setPayError(result.message);
    }
  };

  const pay = handleSubmit(async (values) => {
    if (paying || notice?.kind === "slow") return;
    setPayError(null);
    setPaying(true);
    await guard.finish();
    const base: OrderDto.CheckoutBase = {
      paymentMethod: values.paymentMethod,
      recipientName: values.recipientName.trim(),
      recipientPhone: values.recipientPhone,
      zipCode: values.zipCode,
      address: values.address,
      addressDetail: values.addressDetail.trim(),
      deliveryRequest: values.deliveryRequest,
      ...(values.paymentMethod === "VIRTUAL_ACCOUNT" && { escrow: values.escrow }),
      ...(!chosen &&
        values.save && {
          saveAddress: { label: values.saveLabel.trim(), asDefault: values.saveAsDefault },
        }),
    };
    let completed = false;
    let confirming = false;
    try {
      const window =
        target.kind === "cart"
          ? await OrderApi.placeCart({
              ...base,
              optionIds: target.items.map((item) => item.productOptionId),
              expectedAmount: summary.saleTotal,
            })
          : await OrderApi.placeEstimate({
              ...base,
              estimateRequestId: target.detail.id,
              basedOn,
              customAgreed: hasCustom && values.customAgreed,
            });
      const result = await requestPayment({
        paymentId: window.paymentId,
        orderName: window.orderName,
        totalAmount: window.totalAmount,
        payMethod: window.paymentMethod,
        customer: window.customer,
        virtualAccountDueAt: window.virtualAccountDueAt,
        escrow: window.escrow,
        products: window.products,
      });
      // 고객이 결제 창을 닫았으면 아무것도 띄우지 않고 주문서에 둔다
      if (result === "closed") return;
      if (result !== "done") {
        setPayError(
          "결제가 완료되지 않았습니다. 카드사 결제 창의 안내를 확인하고 다시 결제해 주세요.",
        );
        return;
      }
      confirming = true;
      const detail = await OrderApi.confirmPayment(window.orderId);
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
      queryClient.invalidateQueries({ queryKey: estimateKeys.all });
      if (base.saveAddress) {
        queryClient.invalidateQueries({ queryKey: deliveryAddressKeys.list() });
      }
      queryClient.setQueryData(orderKeys.detail(detail.id), detail);
      completed = true;
      router.replace(`/order/${detail.id}/complete`);
    } catch (error) {
      showError(error, confirming);
    } finally {
      if (!completed) setPaying(false);
    }
  });

  const dueDate = formatStoreDay(depositDueDate(todayIso(), target.kind === "estimate"));

  return (
    <form
      onSubmit={pay}
      noValidate
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14"
    >
      <div className="space-y-11">
        <section>
          <SectionTitle
            note={
              target.kind === "estimate"
                ? `${sheet?.storeName ?? `${estimate?.customerName} 님`} 견적서`
                : `${rows.length}건`
            }
          >
            주문 상품
          </SectionTitle>
          <table className="w-full border-collapse border-t-2 border-black text-sm">
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-b border-[#ebebeb]">
                  <td className="h-14 px-1.5 py-2 break-keep">
                    {row.name}
                    {row.kind && (
                      <span className="ml-1 text-[13px] text-[#8a8a8a]">({row.kind})</span>
                    )}
                    <small className="block text-xs text-[#8a8a8a] tabular-nums">{row.spec}</small>
                    {row.custom && (
                      <span className="mt-[3px] block text-xs text-store-danger">
                        주문제작품은 제작 착수 후 단순 변심으로 취소·반품할 수 없습니다
                      </span>
                    )}
                  </td>
                  <td className="w-[70px] px-1.5 text-center text-[#555] tabular-nums">
                    {row.quantity}개
                  </td>
                  <td className="w-[150px] px-1.5 text-right font-semibold tabular-nums">
                    {row.listPrice > row.salePrice && (
                      <s className="block text-xs font-normal text-[#a3a3a3]">
                        {formatPrice(row.listPrice * row.quantity)}
                      </s>
                    )}
                    {row.listPrice > row.salePrice && (
                      <span className="mr-1 text-[#e5352c]">
                        {Math.round((1 - row.salePrice / row.listPrice) * 100)}%
                      </span>
                    )}
                    {formatPrice(row.salePrice * row.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {target.kind === "estimate" && (
            <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
              바꿀 내용은 담당자에게 연락해 주세요.
            </p>
          )}
          {hasCustom && (
            <div className="mt-3 rounded-[4px] bg-[#fafafa] p-4">
              <label className="flex cursor-pointer items-start gap-2 text-sm leading-[1.6] break-keep text-[#333]">
                <input
                  type="checkbox"
                  {...register("customAgreed")}
                  className="mt-[3px] size-[18px] shrink-0 accent-black"
                />
                <span>
                  <b>[필수]</b> 주문제작품의 취소·반품 제한에 동의합니다.
                </span>
              </label>
              {errors.customAgreed && (
                <StoreFieldMessage>{errors.customAgreed.message}</StoreFieldMessage>
              )}
            </div>
          )}
        </section>

        <section>
          <SectionTitle>주문자</SectionTitle>
          <div className="border-t-2 border-black">
            <Row label="이름">
              <div className="pt-[9px] text-[#333]">{member.name}</div>
            </Row>
            <Row label="휴대폰 번호">
              <div className="pt-[9px] text-[#333]">{formatPhone(member.phone)}</div>
            </Row>
          </div>
        </section>

        <section>
          <SectionTitle
            action={
              addresses.length > 0 && (
                <button
                  type="button"
                  onClick={() => setChangeOpen(true)}
                  className="h-10 rounded-[4px] bg-[#eef0f3] px-3.5 text-[13px] whitespace-nowrap text-[#1a1b1f]"
                >
                  배송지 변경
                </button>
              )
            }
          >
            배송지
          </SectionTitle>
          {chosen ? (
            <div className="rounded-md border border-[#e5e5e5] px-[18px] py-4 leading-[1.7]">
              <div className="flex items-center gap-1.5 text-[15px] font-bold">
                {chosen.label}
                {chosen.isDefault && <DefaultBadge />}
              </div>
              <div className="text-[#333]">
                {chosen.recipientName} · {formatPhone(chosen.recipientPhone)}
              </div>
              <div className="text-[#555]">
                ({chosen.zipCode}) {chosen.address}, {chosen.addressDetail}
              </div>
            </div>
          ) : (
            <>
              <div className="border-t-2 border-black">
                <Row label="받는 사람" required>
                  <input
                    {...register("recipientName")}
                    maxLength={20}
                    aria-label="받는 사람"
                    className={storeFormInputClass(
                      Boolean(errors.recipientName),
                      "w-full sm:w-[260px]",
                    )}
                  />
                  {errors.recipientName && (
                    <StoreFieldMessage>{errors.recipientName.message}</StoreFieldMessage>
                  )}
                </Row>
                <Row label="휴대폰 번호" required>
                  <input
                    {...register("recipientPhone")}
                    inputMode="numeric"
                    maxLength={11}
                    aria-label="휴대폰 번호"
                    className={storeFormInputClass(
                      Boolean(errors.recipientPhone),
                      "w-full sm:w-[260px]",
                    )}
                  />
                  {errors.recipientPhone && (
                    <StoreFieldMessage>{errors.recipientPhone.message}</StoreFieldMessage>
                  )}
                </Row>
                <Row label="주소" required>
                  <div className="flex items-center gap-2">
                    <input
                      {...register("zipCode")}
                      readOnly
                      placeholder="우편번호"
                      aria-label="우편번호"
                      className={storeFormInputClass(Boolean(errors.zipCode), "w-[140px]")}
                    />
                    <button
                      type="button"
                      onClick={findAddress}
                      className="h-10 rounded-[4px] border border-[#d0d0d0] bg-white px-3.5 text-[13px] whitespace-nowrap"
                    >
                      주소 검색
                    </button>
                  </div>
                  <input
                    {...register("address")}
                    readOnly
                    placeholder="주소 검색으로 입력됩니다"
                    aria-label="주소"
                    className={cn(storeFormInputClass(Boolean(errors.zipCode)), "mt-2")}
                  />
                  <input
                    {...register("addressDetail")}
                    maxLength={50}
                    placeholder="상세 주소 (건물명, 동·호수)"
                    aria-label="상세 주소"
                    className={cn(storeFormInputClass(Boolean(errors.addressDetail)), "mt-2")}
                  />
                  {(errors.zipCode || errors.addressDetail) && (
                    <StoreFieldMessage>
                      {errors.zipCode?.message ?? errors.addressDetail?.message}
                    </StoreFieldMessage>
                  )}
                  {sheet && (
                    <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
                      견적서의 설치 주소로 채웠습니다.
                    </p>
                  )}
                </Row>
              </div>
              <div className="mt-3 rounded-[4px] bg-[#fafafa] px-3.5 py-3">
                <label
                  className={cn(
                    "inline-flex items-center gap-2 text-sm",
                    full ? "cursor-default text-[#b5b5b5]" : "cursor-pointer text-[#333]",
                  )}
                >
                  <input
                    type="checkbox"
                    {...register("save")}
                    disabled={full}
                    className="size-[18px] accent-black"
                  />
                  배송지 목록에 저장
                </label>
                {full && (
                  <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
                    배송지는 20개까지 저장할 수 있습니다. 마이페이지 배송지 관리에서 지운 뒤 저장해
                    주세요.
                  </p>
                )}
                {save && !full && (
                  <>
                    <input
                      {...register("saveLabel")}
                      maxLength={30}
                      placeholder="배송지 이름 (예: 광주점, 본사)"
                      aria-label="배송지 이름"
                      className={cn(
                        storeFormInputClass(Boolean(errors.saveLabel), "w-full sm:w-[260px]"),
                        "mt-2.5 block",
                      )}
                    />
                    {errors.saveLabel && (
                      <StoreFieldMessage>{errors.saveLabel.message}</StoreFieldMessage>
                    )}
                    <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-sm text-[#333]">
                      <input
                        type="checkbox"
                        {...register("saveAsDefault")}
                        className="size-[18px] accent-black"
                      />
                      기본 배송지로
                    </label>
                  </>
                )}
              </div>
            </>
          )}
          <div className="mt-4 border-t-2 border-black">
            <Row label="배송 요청 사항">
              <input
                {...register("deliveryRequest")}
                maxLength={100}
                placeholder="예: 오전에 와 주세요"
                aria-label="배송 요청 사항"
                className={storeFormInputClass(Boolean(errors.deliveryRequest))}
              />
            </Row>
          </div>
          <p className="mx-0.5 mt-1.5 text-xs text-[#8a8a8a]">
            배송 방법(직접 배달·택배)은 담당자가 연락드려 안내합니다.
          </p>
        </section>

        <section>
          <SectionTitle>결제 수단</SectionTitle>
          <div
            role="radiogroup"
            aria-label="결제 수단"
            className="grid items-start gap-2.5 sm:grid-cols-2"
          >
            {(
              [
                ["CARD", "카드"],
                ["VIRTUAL_ACCOUNT", "계좌 입금"],
              ] as const
            ).map(([value, label]) => {
              const on = paymentMethod === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setValue("paymentMethod", value)}
                  className={cn(
                    "block rounded-md bg-white px-4 py-3.5 text-left",
                    on ? "border-[1.5px] border-black" : "border border-[#e0e0e0]",
                  )}
                >
                  <b className="flex items-center gap-2 text-[15px] text-[#222]">
                    <span
                      className={cn(
                        "size-4 flex-none rounded-full",
                        on ? "border-[5px] border-black" : "border-[1.5px] border-[#c4c4c4]",
                      )}
                    />
                    {label}
                  </b>
                </button>
              );
            })}
          </div>
          {paymentMethod === "VIRTUAL_ACCOUNT" && (
            <>
              <p className="mx-0.5 mt-2.5 text-sm leading-[1.6] break-keep text-[#c62f35]">
                입금 기한 <b>{dueDate} 자정</b>까지이며, 미입금 시 자동 취소됩니다.
              </p>
              <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-[4px] bg-[#fafafa] p-4 text-sm leading-[1.6] text-[#333]">
                <input
                  type="checkbox"
                  {...register("escrow")}
                  className="mt-[3px] size-[18px] shrink-0 accent-black"
                />
                <span className="break-keep">
                  구매안전서비스(에스크로) 이용
                  <small className="block text-xs text-[#8a8a8a]">
                    입금액은 결제대행사가 보관하며, 상품 수령 후 당사에 지급됩니다.
                  </small>
                </span>
              </label>
            </>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-4">
        {payError && (
          <p role="alert" className="mb-3 text-[13px] leading-normal text-store-danger">
            {payError}
          </p>
        )}
        <PriceSummary title="결제 금액" totalLabel="총 결제 금액" summary={summary} />
        <button
          type="submit"
          disabled={paying || notice?.kind === "slow"}
          className="mt-4 flex h-[52px] w-full items-center justify-center gap-1.5 rounded-[4px] bg-black text-[15px] font-semibold whitespace-nowrap text-white disabled:cursor-default disabled:bg-[#e2e2e2] disabled:text-[#a3a3a3]"
        >
          {summary.discount > 0 && (
            <s className="font-normal text-[#8a8a8a]">{formatPrice(summary.listTotal)}</s>
          )}
          {formatPrice(summary.saleTotal)} 결제하기 ({summary.count}개)
        </button>
      </aside>

      {changeOpen && (
        <AddressChangeDialog
          addresses={addresses}
          currentId={chosen?.id ?? null}
          onPick={pickAddress}
          onNew={startNewInput}
          onClose={() => setChangeOpen(false)}
        />
      )}
      {notice && (
        <CheckoutBlockDialog
          notice={notice}
          onNavigate={guard.ask}
          onClose={() => (notice.kind === "slow" ? router.replace("/my/order") : setNotice(null))}
        />
      )}
      <StoreLeaveDialog guard={guard} />
    </form>
  );
}

function fromAddress(address: DeliveryAddressDto.Summary) {
  return {
    recipientName: address.recipientName,
    recipientPhone: address.recipientPhone,
    zipCode: address.zipCode,
    address: address.address,
    addressDetail: address.addressDetail,
  };
}

// 묶음 제목 18px + 회색 작은 글 + 오른쪽 버튼
function SectionTitle({
  children,
  note,
  action,
}: {
  children: ReactNode;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold">
      {children}
      {note && <small className="text-[13px] font-normal text-[#8a8a8a]">{note}</small>}
      {action && <span className="ml-auto">{action}</span>}
    </h2>
  );
}

// 폼 한 줄: 왼쪽 이름 150px (640px 미만은 이름을 위로)
function Row({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-[#ebebeb] px-1 py-3.5 sm:flex-row sm:gap-0">
      <span className="flex-none font-medium text-[#333] sm:w-[150px] sm:pt-[9px]">
        {label}
        {required && <span className="text-[#f31110]"> *</span>}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
