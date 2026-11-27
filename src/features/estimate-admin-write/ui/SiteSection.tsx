"use client";

import type { ReactNode } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import {
  type EstimateDto,
  formatArea,
  GAS_TYPE_LABEL,
  POWER_TYPE_LABEL,
} from "@/entities/estimate";
import { cn, openPostcode, todayIso } from "@/shared/lib";
import {
  AdminButton,
  AdminDatePicker,
  AdminFieldError,
  AdminInput,
  AdminSegment,
  AdminTable,
} from "@/shared/ui/admin";
import type { EstimateWriteSchema } from "../model/schema/estimateWriteSchema";
import WriteSection from "./WriteSection";

const TH =
  "w-[140px] border-b border-admin-head-line bg-admin-fill px-4 py-2 text-center font-semibold text-admin-text";
const TD = "border-b border-admin-head-line px-3 py-2";

const GAS_OPTIONS = (["LNG", "LPG", "UNKNOWN"] as const).map((value) => ({
  value,
  label: GAS_TYPE_LABEL[value],
}));
// 버튼 안에는 짧게 쓴다
const POWER_OPTIONS = [
  { value: "SINGLE", label: "단상" },
  { value: "THREE", label: "삼상" },
  { value: "UNKNOWN", label: "미확인" },
] as const;

interface Props {
  request: EstimateDto.Sheet;
  readOnly: boolean;
}

// 현장 확인 정보: 평수 · 가스·전기 · 설치 주소 · 납품 예정일. 처음에는 요청서 값이 들어 있다
export default function SiteSection({ request, readOnly }: Props) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<EstimateWriteSchema.FormValues>();
  const values = useWatch({ control });

  // 평수 옆 회색 "요청 6평", 바뀌면 파랑 "요청 6평 → 바뀜"
  const was = (requested: number, now: string | undefined) => {
    const changed = Number(now) !== requested;
    return (
      <span
        className={cn("ml-2 text-xs", changed ? "font-semibold text-edit" : "text-admin-muted")}
      >
        요청 {formatArea(requested)}
        {changed && " → 바뀜"}
      </span>
    );
  };

  const searchAddress = () =>
    openPostcode((result) => {
      setValue("zipCode", result.zonecode, { shouldDirty: true, shouldValidate: true });
      setValue(
        "address",
        result.userSelectedType === "R" ? result.roadAddress : result.jibunAddress,
        { shouldDirty: true, shouldValidate: true },
      );
    });

  const error = (message: string | undefined): ReactNode =>
    message && <AdminFieldError>{message}</AdminFieldError>;

  if (readOnly) {
    return (
      <WriteSection title="현장 확인 정보">
        <AdminTable>
          <table className="w-full border-collapse [&_tr:last-child>*]:border-b-0">
            <tbody>
              <tr>
                <th className={TH}>매장 평수</th>
                <td className={TD}>{values.storeArea}평</td>
                <th className={TH}>주방 평수</th>
                <td className={TD}>{values.kitchenArea}평</td>
              </tr>
              <tr>
                <th className={TH}>가스</th>
                <td className={TD}>{values.gasType && GAS_TYPE_LABEL[values.gasType]}</td>
                <th className={TH}>전기</th>
                <td className={TD}>{values.powerType && POWER_TYPE_LABEL[values.powerType]}</td>
              </tr>
              <tr>
                <th className={TH}>설치 주소</th>
                <td className={TD} colSpan={3}>
                  ({values.zipCode}) {values.address} {values.addressDetail}
                </td>
              </tr>
              <tr>
                <th className={TH}>납품 예정일</th>
                <td className={TD} colSpan={3}>
                  {values.deliveryDate || <span className="text-admin-muted">-</span>}
                </td>
              </tr>
            </tbody>
          </table>
        </AdminTable>
      </WriteSection>
    );
  }

  return (
    <WriteSection
      title="현장 확인 정보"
      note="처음에는 요청서 값이 들어 있습니다. 현장에서 확인한 값으로 고쳐 주세요"
    >
      <AdminTable>
        <table className="w-full border-collapse [&_tr:last-child>*]:border-b-0">
          <tbody>
            <tr>
              <th className={TH}>
                <label htmlFor="storeArea">매장 평수</label>
              </th>
              <td className={TD}>
                <AdminInput
                  id="storeArea"
                  inputMode="decimal"
                  className="w-[72px] text-right"
                  aria-invalid={Boolean(errors.storeArea)}
                  {...register("storeArea")}
                />{" "}
                평{was(request.storeArea, values.storeArea)}
                {error(errors.storeArea?.message)}
              </td>
              <th className={TH}>
                <label htmlFor="kitchenArea">주방 평수</label>
              </th>
              <td className={TD}>
                <AdminInput
                  id="kitchenArea"
                  inputMode="decimal"
                  className="w-[72px] text-right"
                  aria-invalid={Boolean(errors.kitchenArea)}
                  {...register("kitchenArea")}
                />{" "}
                평{was(request.kitchenArea, values.kitchenArea)}
                {error(errors.kitchenArea?.message)}
              </td>
            </tr>
            <tr>
              <th className={TH}>가스</th>
              <td className={TD}>
                <Controller
                  control={control}
                  name="gasType"
                  render={({ field }) => (
                    <AdminSegment
                      aria-label="가스"
                      options={GAS_OPTIONS}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </td>
              <th className={TH}>전기</th>
              <td className={TD}>
                <Controller
                  control={control}
                  name="powerType"
                  render={({ field }) => (
                    <AdminSegment
                      aria-label="전기"
                      options={[...POWER_OPTIONS]}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </td>
            </tr>
            <tr>
              <th className={TH}>설치 주소</th>
              <td className={TD} colSpan={3}>
                <div className="flex items-center gap-1.5">
                  <AdminInput
                    aria-label="우편번호"
                    readOnly
                    className="w-[120px]"
                    aria-invalid={Boolean(errors.zipCode || errors.address)}
                    {...register("zipCode")}
                  />
                  <AdminButton variant="outline" size="compact" onClick={searchAddress}>
                    주소 검색
                  </AdminButton>
                  <AdminInput
                    aria-label="주소"
                    readOnly
                    className="w-[360px]"
                    {...register("address")}
                  />
                  <AdminInput
                    aria-label="상세 주소"
                    maxLength={50}
                    className="w-[200px]"
                    aria-invalid={Boolean(errors.addressDetail)}
                    {...register("addressDetail")}
                  />
                </div>
                {error(errors.zipCode?.message ?? errors.address?.message)}
                {error(errors.addressDetail?.message)}
              </td>
            </tr>
            <tr>
              <th className={TH}>납품 예정일</th>
              <td className={TD} colSpan={3}>
                <Controller
                  control={control}
                  name="deliveryDate"
                  render={({ field, fieldState }) => (
                    <AdminDatePicker
                      label="납품 예정일"
                      value={field.value}
                      onChange={field.onChange}
                      min={todayIso()}
                      invalid={Boolean(fieldState.error)}
                    />
                  )}
                />
                {error(errors.deliveryDate?.message)}
              </td>
            </tr>
          </tbody>
        </table>
      </AdminTable>
    </WriteSection>
  );
}
