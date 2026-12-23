"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, type FieldErrors, useForm, useWatch } from "react-hook-form";
import { BUSINESS_TYPE_LABEL, type EstimateDto } from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import {
  applyServerFieldErrors,
  cn,
  formatPhone,
  openPostcode,
  toast,
  todayIso,
  useLeaveGuard,
} from "@/shared/lib";
import { DatePicker, Dialog, storeButtonClass, storeFormInputClass } from "@/shared/ui";
import { EstimateRequestSchema } from "../model/schema/estimateRequestSchema";
import { useCreateEstimate, useUpdateEstimate } from "../model/useEstimateRequestActions";
import { BusinessTiles, DescribedCards, SegmentButtons } from "./ChoiceControls";
import FileField from "./FileField";
import { FormError, FormHint, FormRow, FormSection } from "./FormParts";

const BUSINESS_OPTIONS = (Object.keys(BUSINESS_TYPE_LABEL) as EstimateDto.BusinessType[]).map(
  (value) => ({
    value,
    label: BUSINESS_TYPE_LABEL[value],
  }),
);
const STORE_STATE_OPTIONS = [
  { value: "NEW" as const, label: "신규 창업", description: "인테리어 공사 전·공사 중인 매장" },
  {
    value: "OPERATING" as const,
    label: "리모델링",
    description: "영업 중인 매장의 주방 설비 교체·증설",
  },
];
const GAS_OPTIONS = [
  { value: "LNG" as const, label: "LNG (도시가스)" },
  { value: "LPG" as const, label: "LPG" },
  { value: "UNKNOWN" as const, label: "미확인" },
];
const POWER_OPTIONS = [
  { value: "SINGLE" as const, label: "단상 220V" },
  { value: "THREE" as const, label: "삼상 380V" },
  { value: "UNKNOWN" as const, label: "미확인" },
];

type Mode =
  | { kind: "create" }
  | { kind: "edit"; id: number; version: number; initial: EstimateRequestSchema.FormValues };

interface Props {
  mode: Mode;
  // 연락처 줄에 글자로만 보인다 (회원 정보)
  customerName: string;
  customerPhone: string | null;
}

// 견적 요청·요청서 수정 (한 페이지 네 묶음 + 처음 요청 때만 주문제작품 동의)
export default function EstimateRequestForm({ mode, customerName, customerPhone }: Props) {
  const router = useRouter();
  const editing = mode.kind === "edit";
  const create = useCreateEstimate();
  const update = useUpdateEstimate(editing ? mode.id : 0);
  const [blocked, setBlocked] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    formState: { errors, isDirty, isSubmitting, isSubmitSuccessful },
  } = useForm<EstimateRequestSchema.FormValues>({
    resolver: zodResolver(
      editing ? EstimateRequestSchema.FormSchema : EstimateRequestSchema.CreateSchema,
    ),
    defaultValues: editing ? mode.initial : EstimateRequestSchema.EMPTY,
    // 고치면 그 칸의 빨간 표시가 바로 사라진다
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const leaveGuard = useLeaveGuard(isDirty && !isSubmitSuccessful);
  const storeState = useWatch({ control, name: "storeState" });
  const floorLevel = useWatch({ control, name: "floorLevel" });

  // 첫 번째 오류 칸으로 스크롤하고, 입력칸이면 커서를 둔다
  const onInvalid = (fieldErrors: FieldErrors<EstimateRequestSchema.FormValues>) => {
    const first = document.querySelector<HTMLElement>(
      Object.keys(fieldErrors)
        .map((name) => `[data-field="${name}"]`)
        .join(","),
    );
    first?.scrollIntoView({ block: "center" });
    first
      ?.querySelector<HTMLElement>("input:not([readonly]):not([type=checkbox]), textarea, button")
      ?.focus({ preventScroll: true });
  };

  const onServerError = (error: unknown) => {
    if (error instanceof ApiError && error.code === "ESTIMATE_ALREADY_ASSIGNED")
      return setBlocked(true);
    if (applyServerFieldErrors(error, setError) > 0) return;
    setError("root", {
      message:
        error instanceof Error ? error.message : "보내지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
    });
  };

  const onSubmit = async (values: EstimateRequestSchema.FormValues) => {
    const body = EstimateRequestSchema.toSaveBody(values);
    try {
      if (editing) {
        await update.mutateAsync({ ...body, version: mode.version });
        toast("요청서를 수정했습니다.");
        router.push(`/support/estimate/${mode.id}`);
      } else {
        const created = await create.mutateAsync({
          ...body,
          customAgreement: values.customAgreement,
        });
        router.push(`/support/estimate/done?id=${created.id}`);
      }
    } catch (error) {
      onServerError(error);
    }
  };

  // 주소·우편번호·지역은 주소 검색 결과로만 채운다. 고른 주소 종류(도로명·지번)를 그대로 쓴다
  const findAddress = () =>
    openPostcode((result) => {
      const options = { shouldDirty: true, shouldValidate: true };
      setValue("zipCode", result.zonecode, options);
      setValue(
        "address",
        result.userSelectedType === "J" ? result.jibunAddress : result.roadAddress,
        options,
      );
      setValue("regionSido", result.sido, options);
      setValue("regionSigungu", result.sigungu, options);
      setFocus("addressDetail");
    }).catch(() =>
      setError("zipCode", { message: "주소 검색을 열지 못했습니다. 잠시 뒤 다시 시도해 주세요." }),
    );

  return (
    <div className="max-w-[900px]">
      <h1 className="mb-2 text-[22px] leading-[normal] font-bold">
        {editing ? "요청서 수정" : "견적 요청"}
      </h1>
      {editing ? (
        <p className="mb-7 text-sm leading-[1.6] text-[#666]">
          담당자 배정 전까지만 수정할 수 있습니다.
        </p>
      ) : (
        <div className="mb-7" />
      )}
      <form noValidate onSubmit={handleSubmit(onSubmit, onInvalid)}>
        <FormSection title="가게 정보">
          <FormRow label="업종" required name="businessType">
            <Controller
              control={control}
              name="businessType"
              render={({ field }) => (
                <BusinessTiles
                  label="업종"
                  value={field.value}
                  onChange={field.onChange}
                  options={BUSINESS_OPTIONS}
                />
              )}
            />
            <FormError>{errors.businessType?.message}</FormError>
          </FormRow>
          <FormRow label="가게 상태" required name="storeState">
            <Controller
              control={control}
              name="storeState"
              render={({ field }) => (
                <DescribedCards
                  label="가게 상태"
                  value={field.value}
                  onChange={field.onChange}
                  options={STORE_STATE_OPTIONS}
                />
              )}
            />
            <FormError>{errors.storeState?.message}</FormError>
          </FormRow>
          <FormRow label="가게 이름" name="storeName">
            <input
              {...register("storeName")}
              maxLength={30}
              placeholder="예: 한끼식당 강남점"
              aria-label="가게 이름"
              className={storeFormInputClass(Boolean(errors.storeName), "w-full sm:w-[260px]")}
            />
            <FormHint>
              간판에 쓰는 상호를 입력해 주세요. 가맹점은 지점명까지 입력합니다.
              <br />
              상호가 정해지지 않았으면 비워 두셔도 됩니다.
            </FormHint>
            <FormError>{errors.storeName?.message}</FormError>
          </FormRow>
          <FormRow label="오픈 예정일" name="openDate">
            <Controller
              control={control}
              name="openDate"
              render={({ field }) => (
                <DatePicker
                  label="오픈 예정일"
                  value={field.value}
                  onChange={field.onChange}
                  min={todayIso()}
                />
              )}
            />
          </FormRow>
          <FormRow label="주요 메뉴" name="mainMenu">
            <input
              {...register("mainMenu")}
              maxLength={100}
              placeholder="예: 한식 백반, 제육볶음"
              aria-label="주요 메뉴"
              className={storeFormInputClass(Boolean(errors.mainMenu))}
            />
            <FormError>{errors.mainMenu?.message}</FormError>
          </FormRow>
        </FormSection>

        <FormSection title="설치 장소">
          <FormRow label="주소" required name="zipCode">
            <div className="flex flex-wrap items-center gap-2">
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
            <div data-field="addressDetail">
              <input
                {...register("addressDetail")}
                maxLength={50}
                placeholder="상세 주소 (건물명, 동·호수)"
                aria-label="상세 주소"
                className={cn(storeFormInputClass(Boolean(errors.addressDetail)), "mt-2")}
              />
            </div>
            <FormError>{errors.zipCode?.message ?? errors.addressDetail?.message}</FormError>
          </FormRow>
          <FormRow label="층" required name="floorNumber">
            <div className="flex flex-wrap items-center gap-2">
              <Controller
                control={control}
                name="floorLevel"
                render={({ field }) => (
                  <SegmentButtons
                    label="지상·지하"
                    small
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "GROUND", label: "지상" },
                      { value: "BASEMENT", label: "지하" },
                    ]}
                  />
                )}
              />
              <span className="inline-flex items-center gap-1.5">
                <input
                  {...register("floorNumber")}
                  inputMode="numeric"
                  maxLength={2}
                  aria-label={floorLevel === "BASEMENT" ? "지하 층수" : "지상 층수"}
                  className={storeFormInputClass(Boolean(errors.floorNumber), "w-20")}
                />
                <span className="text-[#555]">층</span>
              </span>
            </div>
            <FormError>{errors.floorNumber?.message}</FormError>
          </FormRow>
          <FormRow label="엘리베이터" required name="hasElevator">
            <Controller
              control={control}
              name="hasElevator"
              render={({ field }) => (
                <SegmentButtons
                  label="엘리베이터"
                  small
                  invalid={Boolean(errors.hasElevator)}
                  value={field.value}
                  onChange={field.onChange}
                  options={[
                    { value: "YES", label: "있음" },
                    { value: "NO", label: "없음" },
                  ]}
                />
              )}
            />
            <FormHint>장비 반입에 사용할 수 있는 엘리베이터가 있는지 선택해 주세요.</FormHint>
            <FormError>{errors.hasElevator?.message}</FormError>
          </FormRow>
          {storeState === "OPERATING" && (
            <FormRow label="철거" name="needsDemolition">
              <label className="inline-flex cursor-pointer items-center gap-2 pt-[9px] text-sm text-[#333]">
                <input
                  type="checkbox"
                  {...register("needsDemolition")}
                  className="size-[18px] accent-black"
                />
                기존 설비 철거 필요
              </label>
            </FormRow>
          )}
        </FormSection>

        <FormSection title="주방">
          {(["storeArea", "kitchenArea"] as const).map((name) => (
            <FormRow
              key={name}
              label={name === "storeArea" ? "매장 평수" : "주방 평수"}
              required
              name={name}
            >
              <span className="inline-flex items-center gap-1.5">
                <input
                  {...register(name)}
                  inputMode="decimal"
                  aria-label={name === "storeArea" ? "매장 평수" : "주방 평수"}
                  className={storeFormInputClass(Boolean(errors[name]), "w-[140px]")}
                />
                <span className="text-[#555]">평</span>
              </span>
              {name === "storeArea" && (
                <FormHint>대략적인 면적을 입력해 주세요. (1평 ≈ 3.3㎡)</FormHint>
              )}
              <FormError>{errors[name]?.message}</FormError>
            </FormRow>
          ))}
          <FormRow label="가스" required name="gasType">
            <Controller
              control={control}
              name="gasType"
              render={({ field }) => (
                <SegmentButtons
                  label="가스"
                  invalid={Boolean(errors.gasType)}
                  value={field.value}
                  onChange={field.onChange}
                  options={GAS_OPTIONS}
                />
              )}
            />
            <FormError>{errors.gasType?.message}</FormError>
          </FormRow>
          <FormRow label="전기" name="powerType">
            <Controller
              control={control}
              name="powerType"
              render={({ field }) => (
                <SegmentButtons
                  label="전기"
                  value={field.value}
                  onChange={field.onChange}
                  options={POWER_OPTIONS}
                />
              )}
            />
          </FormRow>
        </FormSection>

        <FormSection title="요구사항">
          <FormRow label="요구사항" required name="requirement">
            <textarea
              {...register("requirement")}
              maxLength={2000}
              aria-label="요구사항"
              placeholder="필요한 장비, 예산 등을 입력해 주세요. 예: 4구 레인지와 냉장고 2대가 필요합니다. 예산은 1,500만 원 정도입니다."
              className={cn(
                storeFormInputClass(Boolean(errors.requirement)),
                "h-[120px] resize-y py-2.5 leading-[1.6]",
              )}
            />
            <FormError>{errors.requirement?.message}</FormError>
          </FormRow>
          <FormRow label="사진·도면" name="files">
            <Controller
              control={control}
              name="files"
              render={({ field }) => (
                <FileField
                  files={field.value}
                  onChange={field.onChange}
                  error={
                    errors.files?.message ?? errors.files?.find?.((item) => item?.key)?.key?.message
                  }
                />
              )}
            />
          </FormRow>
          <FormRow label="연락 가능한 시간" name="contactTime">
            <input
              {...register("contactTime")}
              maxLength={50}
              placeholder="예: 평일 오후 2~5시"
              aria-label="연락 가능한 시간"
              className={storeFormInputClass(Boolean(errors.contactTime))}
            />
            <FormError>{errors.contactTime?.message}</FormError>
          </FormRow>
          <FormRow label="연락처">
            <p className="pt-[9px] text-[#333]">
              {customerName}
              {customerPhone && ` · ${formatPhone(customerPhone)}`}
              <small className="ml-1.5 text-[#8a8a8a]">회원 정보의 연락처로 연락드립니다</small>
            </p>
          </FormRow>
        </FormSection>

        {!editing && (
          <section data-field="customAgreement" className="mt-7 rounded-[4px] bg-[#fafafa] p-4">
            <label className="flex cursor-pointer items-start gap-2 text-sm leading-[1.6] text-[#333]">
              <input
                type="checkbox"
                {...register("customAgreement")}
                className="mt-[3px] size-[18px] shrink-0 accent-black"
              />
              <span className={cn(errors.customAgreement && "text-store-danger")}>
                <b>[필수]</b> 견적서에 주문제작품이 포함되면 제작 착수 후에는 단순 변심으로
                취소·반품할 수 없는 것에 동의합니다.
              </span>
            </label>
            <FormError>{errors.customAgreement?.message}</FormError>
          </section>
        )}

        {errors.root && (
          <p className="mt-5 rounded-[4px] border border-[#f7c6c6] bg-[#fff5f5] px-3.5 py-3 text-[13px] text-danger">
            {errors.root.message}
          </p>
        )}

        <div className="mt-8 flex justify-center gap-2">
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => router.push(`/support/estimate/${mode.id}`)}
                className={storeButtonClass({ variant: "line" })}
              >
                취소
              </button>
              <button type="submit" disabled={isSubmitting} className={storeButtonClass()}>
                저장
              </button>
            </>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(storeButtonClass(), "min-w-60")}
            >
              견적 요청
            </button>
          )}
        </div>
      </form>

      <Dialog
        variant="store"
        open={leaveGuard.pendingHref !== null}
        onClose={leaveGuard.stay}
        title="작성을 그만둘까요?"
        actions={
          <>
            <button
              type="button"
              onClick={leaveGuard.stay}
              className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
            >
              계속 작성
            </button>
            <button
              type="button"
              onClick={leaveGuard.leave}
              className={cn(storeButtonClass({ variant: "danger", size: "sm" }), "px-6")}
            >
              나가기
            </button>
          </>
        }
      >
        입력한 내용은 저장되지 않습니다.
      </Dialog>
      {editing && (
        <Dialog
          variant="store"
          open={blocked}
          onClose={() => router.push(`/support/estimate/${mode.id}`)}
          title="수정할 수 없음"
          titleClassName="text-danger"
          actions={
            <button
              type="button"
              onClick={() => router.push(`/support/estimate/${mode.id}`)}
              className={cn(storeButtonClass({ size: "sm" }), "px-6")}
            >
              확인
            </button>
          }
        >
          담당자가 배정되어 요청서를 수정할 수 없습니다. 변경할 내용은 담당자에게 연락해 주세요.
        </Dialog>
      )}
    </div>
  );
}
