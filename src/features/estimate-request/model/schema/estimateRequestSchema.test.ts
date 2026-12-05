import { describe, expect, it } from "vitest";
import { EstimateRequestSchema } from "./estimateRequestSchema";

const filled: EstimateRequestSchema.FormValues = {
  ...EstimateRequestSchema.EMPTY,
  businessType: "KOREAN",
  storeState: "NEW",
  storeName: " 한끼식당 광주점 ",
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
  regionSido: "경기",
  regionSigungu: "광주시",
  floorNumber: "1",
  hasElevator: "NO",
  needsDemolition: true,
  storeArea: "25",
  kitchenArea: "6.5",
  gasType: "LNG",
  requirement: "4구 레인지가 필요합니다.",
  customAgreement: true,
};

describe("견적 요청 입력", () => {
  it("빈 폼은 필수 칸마다 오류를 붙인다", () => {
    const paths = EstimateRequestSchema.CreateSchema.safeParse(
      EstimateRequestSchema.EMPTY,
    ).error?.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(
      expect.arrayContaining([
        "businessType",
        "storeState",
        "zipCode",
        "addressDetail",
        "floorNumber",
        "hasElevator",
        "storeArea",
        "kitchenArea",
        "gasType",
        "requirement",
        "customAgreement",
      ]),
    );
  });

  it("층은 지하 1~9층, 지상 1~99층이고, 평수는 소수 첫째 자리까지", () => {
    const bad = (values: Partial<EstimateRequestSchema.FormValues>) =>
      EstimateRequestSchema.CreateSchema.safeParse({ ...filled, ...values }).error?.issues[0]
        .path[0];
    expect(bad({ floorLevel: "BASEMENT", floorNumber: "10" })).toBe("floorNumber");
    expect(bad({ floorNumber: "99" })).toBeUndefined();
    expect(bad({ kitchenArea: "6.55" })).toBe("kitchenArea");
  });

  it("요청서 수정은 동의를 보지 않는다", () => {
    expect(
      EstimateRequestSchema.FormSchema.safeParse({ ...filled, customAgreement: false }).success,
    ).toBe(true);
  });

  it("본문: 층은 B1·1, 빈 칸은 null, 철거는 리모델링일 때만", () => {
    const body = EstimateRequestSchema.toSaveBody({
      ...filled,
      floorLevel: "BASEMENT",
      floorNumber: "01",
    });
    expect(body.floor).toBe("B1");
    expect(body.storeName).toBe("한끼식당 광주점");
    expect(body.openDate).toBeNull();
    expect(body.needsDemolition).toBeNull();
    expect(body.storeArea).toBe(25);
    expect(
      EstimateRequestSchema.toSaveBody({ ...filled, storeState: "OPERATING" }).needsDemolition,
    ).toBe(true);
  });

  it("세종처럼 시·군·구가 없으면 null 로 보낸다", () => {
    expect(
      EstimateRequestSchema.toSaveBody({
        ...filled,
        regionSido: "세종특별자치시",
        regionSigungu: "",
      }).regionSigungu,
    ).toBeNull();
  });
});
