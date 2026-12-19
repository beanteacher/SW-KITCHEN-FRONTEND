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

describe("견적 요청 칸마다", () => {
  // 틀린 칸과 그 문구
  const errors = (values: EstimateRequestSchema.FormValues) => {
    const result = EstimateRequestSchema.CreateSchema.safeParse(values);
    return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
  };

  it("끝값은 통과한다", () => {
    expect(
      errors({
        ...filled,
        storeName: "가".repeat(30),
        mainMenu: "가".repeat(100),
        addressDetail: "가".repeat(50),
        floorNumber: "99",
        storeArea: "9999.9",
        kitchenArea: "0.1",
        requirement: "가".repeat(2000),
        contactTime: "가".repeat(50),
      }),
    ).toEqual([]);
    expect(errors({ ...filled, floorLevel: "BASEMENT", floorNumber: "9" })).toEqual([]);
  });

  it.each<[string, Partial<EstimateRequestSchema.FormValues>, string, string]>([
    ["업종을 고르지 않으면", { businessType: "" }, "businessType", "업종을 선택해 주세요."],
    ["가게 상태를 고르지 않으면", { storeState: "" }, "storeState", "가게 상태를 선택해 주세요."],
    [
      "가게 이름이 30자를 넘으면",
      { storeName: "가".repeat(31) },
      "storeName",
      "가게 이름은 30자 이하입니다.",
    ],
    [
      "주요 메뉴가 100자를 넘으면",
      { mainMenu: "가".repeat(101) },
      "mainMenu",
      "주요 메뉴는 100자 이하입니다.",
    ],
    ["주소를 검색하지 않으면", { zipCode: "" }, "zipCode", "주소를 검색해 입력해 주세요."],
    ["상세 주소가 비면", { addressDetail: " " }, "addressDetail", "상세 주소를 입력해 주세요."],
    [
      "상세 주소가 50자를 넘으면",
      { addressDetail: "가".repeat(51) },
      "addressDetail",
      "상세 주소는 50자 이하입니다.",
    ],
    ["층수가 비면", { floorNumber: " " }, "floorNumber", "층수를 입력해 주세요."],
    [
      "지상 층이 99를 넘으면",
      { floorNumber: "100" },
      "floorNumber",
      "층은 지하 1~9층, 지상 1~99층입니다.",
    ],
    [
      "지하 층이 9를 넘으면",
      { floorLevel: "BASEMENT", floorNumber: "10" },
      "floorNumber",
      "층은 지하 1~9층, 지상 1~99층입니다.",
    ],
    ["층이 0이면", { floorNumber: "0" }, "floorNumber", "층은 지하 1~9층, 지상 1~99층입니다."],
    [
      "엘리베이터 여부를 고르지 않으면",
      { hasElevator: "" },
      "hasElevator",
      "엘리베이터 여부를 선택해 주세요.",
    ],
    ["매장 평수가 비면", { storeArea: " " }, "storeArea", "매장 평수를 입력해 주세요."],
    [
      "매장 평수가 0.1 보다 작으면",
      { storeArea: "0" },
      "storeArea",
      "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.",
    ],
    [
      "매장 평수가 9,999.9 를 넘으면",
      { storeArea: "10000" },
      "storeArea",
      "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.",
    ],
    ["주방 평수가 비면", { kitchenArea: "" }, "kitchenArea", "주방 평수를 입력해 주세요."],
    [
      "주방 평수가 소수 둘째 자리면",
      { kitchenArea: "6.55" },
      "kitchenArea",
      "평수는 0.1~9,999.9평, 소수 첫째 자리까지입니다.",
    ],
    [
      "가스 종류를 고르지 않으면",
      { gasType: "" },
      "gasType",
      "가스 종류를 선택해 주세요. 모르면 [미확인]을 선택해 주세요.",
    ],
    ["요구사항이 비면", { requirement: " " }, "requirement", "요구사항을 입력해 주세요."],
    [
      "요구사항이 2,000자를 넘으면",
      { requirement: "가".repeat(2001) },
      "requirement",
      "요구사항은 2,000자 이하입니다.",
    ],
    [
      "연락 가능한 시간이 50자를 넘으면",
      { contactTime: "가".repeat(51) },
      "contactTime",
      "연락 가능한 시간은 50자 이하입니다.",
    ],
    [
      "주문제작품 안내에 동의하지 않으면",
      { customAgreement: false },
      "customAgreement",
      "주문제작품 안내에 동의해 주세요.",
    ],
  ])("%s 막는다", (_, change, field, message) => {
    expect(errors({ ...filled, ...change })).toEqual([[field, message]]);
  });
});
