import { z } from "zod";
import type { EstimateDto } from "@/entities/estimate";

export * as EstimateRequestSchema from "./estimateRequestSchema";

const BUSINESS_TYPES = [
  "KOREAN",
  "CHINESE",
  "JAPANESE",
  "WESTERN",
  "SNACK",
  "CAFE_BAKERY",
  "CHICKEN_PUB",
  "BBQ",
  "BUFFET",
  "CATERING",
] as const;

// 평수: 0.1~9,999.9, 소수 첫째 자리까지. 칸에는 글자로 둔다
const areaField = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} 평수를 입력해 주세요.`)
    .refine(
      // 비었으면 위 문구 하나만 보인다
      (value) => value === "" || (/^\d{1,4}(\.\d)?$/.test(value) && Number(value) >= 0.1),
      "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.",
    );

// 고르지 않은 칸은 빈 문자열로 둔다. 빈 문자열이면 "선택해 주세요"
const pick = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.union([z.enum(values), z.literal("")]).refine((value) => value !== "", message);

export const FormSchema = z
  .object({
    businessType: pick(BUSINESS_TYPES, "업종을 선택해 주세요."),
    storeState: pick(["NEW", "OPERATING"] as const, "가게 상태를 선택해 주세요."),
    storeName: z.string().trim().max(30, "가게 이름은 30자 이하입니다."),
    openDate: z.string(),
    mainMenu: z.string().trim().max(100, "주요 메뉴는 100자 이하입니다."),
    zipCode: z.string().min(1, "주소를 검색해 입력해 주세요."),
    address: z.string(),
    addressDetail: z
      .string()
      .trim()
      .min(1, "상세 주소를 입력해 주세요.")
      .max(50, "상세 주소는 50자 이하입니다."),
    regionSido: z.string(),
    regionSigungu: z.string(),
    floorLevel: z.enum(["GROUND", "BASEMENT"]),
    floorNumber: z.string().trim().min(1, "층수를 입력해 주세요."),
    hasElevator: pick(["YES", "NO"] as const, "엘리베이터 여부를 선택해 주세요."),
    needsDemolition: z.boolean(),
    storeArea: areaField("매장"),
    kitchenArea: areaField("주방"),
    gasType: pick(
      ["LNG", "LPG", "UNKNOWN"] as const,
      "가스 종류를 선택해 주세요. 모르면 [미확인]을 선택해 주세요.",
    ),
    powerType: z.union([z.enum(["SINGLE", "THREE", "UNKNOWN"]), z.literal("")]),
    requirement: z
      .string()
      .trim()
      .min(1, "요구사항을 입력해 주세요.")
      .max(2000, "요구사항은 2,000자 이하입니다."),
    contactTime: z.string().trim().max(50, "연락 가능한 시간은 50자 이하입니다."),
    files: z
      .array(z.object({ key: z.string(), originalName: z.string(), sizeBytes: z.number() }))
      .max(10),
    // 요청서 수정에는 없다 (처음 요청할 때 받는다)
    customAgreement: z.boolean(),
  })
  .superRefine((values, context) => {
    const max = values.floorLevel === "BASEMENT" ? 9 : 99;
    if (
      values.floorNumber &&
      !(
        /^\d{1,2}$/.test(values.floorNumber) &&
        Number(values.floorNumber) >= 1 &&
        Number(values.floorNumber) <= max
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["floorNumber"],
        message: "층은 지하 1~9층, 지상 1~99층입니다.",
      });
    }
  });

// 처음 요청할 때만 동의를 꼭 받는다
export const CreateSchema = FormSchema.refine((values) => values.customAgreement, {
  path: ["customAgreement"],
  message: "주문제작품 안내에 동의해 주세요.",
});

export type FormValues = z.input<typeof FormSchema>;

export const EMPTY: FormValues = {
  businessType: "",
  storeState: "",
  storeName: "",
  openDate: "",
  mainMenu: "",
  zipCode: "",
  address: "",
  addressDetail: "",
  regionSido: "",
  regionSigungu: "",
  floorLevel: "GROUND",
  floorNumber: "",
  hasElevator: "",
  needsDemolition: false,
  storeArea: "",
  kitchenArea: "",
  gasType: "",
  powerType: "",
  requirement: "",
  contactTime: "",
  files: [],
  customAgreement: false,
};

const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());

// 검사를 통과한 칸 값 → 보낼 본문. 층은 엘리베이터 버튼 글자(B1, 1), 철거는 리모델링일 때만 보낸다
export function toSaveBody(values: FormValues): EstimateDto.SaveBody {
  return {
    businessType: values.businessType as EstimateDto.BusinessType,
    storeState: values.storeState as EstimateDto.StoreState,
    storeName: blankToNull(values.storeName),
    openDate: blankToNull(values.openDate),
    mainMenu: blankToNull(values.mainMenu),
    zipCode: values.zipCode,
    address: values.address,
    addressDetail: values.addressDetail.trim(),
    regionSido: values.regionSido,
    regionSigungu: blankToNull(values.regionSigungu),
    floor: `${values.floorLevel === "BASEMENT" ? "B" : ""}${Number(values.floorNumber)}`,
    hasElevator: values.hasElevator === "YES",
    needsDemolition: values.storeState === "OPERATING" ? values.needsDemolition : null,
    storeArea: Number(values.storeArea),
    kitchenArea: Number(values.kitchenArea),
    gasType: values.gasType as EstimateDto.GasType,
    powerType: values.powerType === "" ? null : values.powerType,
    requirement: values.requirement.trim(),
    contactTime: blankToNull(values.contactTime),
    files: values.files.map(({ key, originalName }) => ({ key, originalName })),
  };
}

// 요청서 수정: 보낸 요청서를 칸 값으로 되돌린다
export function fromSheet(sheet: EstimateDto.Sheet, files: FormValues["files"]): FormValues {
  const basement = sheet.floor.startsWith("B");
  return {
    ...EMPTY,
    businessType: sheet.businessType,
    storeState: sheet.storeState,
    storeName: sheet.storeName ?? "",
    openDate: sheet.openDate ?? "",
    mainMenu: sheet.mainMenu ?? "",
    zipCode: sheet.zipCode,
    address: sheet.address,
    addressDetail: sheet.addressDetail,
    regionSido: sheet.regionSido,
    regionSigungu: sheet.regionSigungu ?? "",
    floorLevel: basement ? "BASEMENT" : "GROUND",
    floorNumber: basement ? sheet.floor.slice(1) : sheet.floor,
    hasElevator: sheet.hasElevator ? "YES" : "NO",
    needsDemolition: sheet.needsDemolition ?? false,
    storeArea: String(sheet.storeArea),
    kitchenArea: String(sheet.kitchenArea),
    gasType: sheet.gasType,
    powerType: sheet.powerType ?? "",
    requirement: sheet.requirement,
    contactTime: sheet.contactTime ?? "",
    files,
  };
}
