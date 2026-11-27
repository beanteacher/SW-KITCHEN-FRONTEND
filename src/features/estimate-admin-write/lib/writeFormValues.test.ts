import { describe, expect, it } from "vitest";
import type { EstimateDto } from "@/entities/estimate";
import { toWriteFormValues } from "./writeFormValues";

const request = {
  storeArea: 25,
  kitchenArea: 6,
  gasType: "LNG",
  powerType: null,
  zipCode: "12773",
  address: "경기 광주시 오포읍 문형산길 00",
  addressDetail: "1층",
} as EstimateDto.Sheet;

const estimate = {
  storeArea: 25,
  kitchenArea: 6.5,
  gasType: "LPG",
  powerType: "THREE",
  zipCode: "12774",
  address: "경기 광주시 오포읍 다른길 1",
  addressDetail: "2층",
  deliveryDate: "2026-12-10",
  staffComment: null,
} as EstimateDto.AdminEstimate;

describe("견적서 작성 폼 처음 값", () => {
  it("견적서가 없으면 요청서 값을 옮겨 온다. 전기를 모르면 미확인으로 둔다", () => {
    expect(toWriteFormValues(request, null)).toEqual({
      storeArea: "25",
      kitchenArea: "6",
      gasType: "LNG",
      powerType: "UNKNOWN",
      zipCode: "12773",
      address: "경기 광주시 오포읍 문형산길 00",
      addressDetail: "1층",
      deliveryDate: "",
      staffComment: "",
    });
  });

  it("견적서가 있으면 견적서 값을 쓴다", () => {
    expect(toWriteFormValues(request, estimate)).toMatchObject({
      kitchenArea: "6.5",
      gasType: "LPG",
      powerType: "THREE",
      zipCode: "12774",
      addressDetail: "2층",
      deliveryDate: "2026-12-10",
      staffComment: "",
    });
  });
});
