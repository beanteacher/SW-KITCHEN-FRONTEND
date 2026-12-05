import { describe, expect, it } from "vitest";
import { staleAssignNotice } from "./assignFailure";

describe("맡기 실패 안내", () => {
  it("다른 담당자가 먼저 맡았으면 누구 요청인지 쓰고 목록을 새로 불러왔다고 알린다", () => {
    expect(staleAssignNotice("ESTIMATE_ALREADY_ASSIGNED", "이식당 님")).toBe(
      "이식당 님 요청은 다른 담당자가 먼저 맡았습니다. 목록을 새로 불러왔습니다.",
    );
    expect(staleAssignNotice("ESTIMATE_NOT_EDITABLE", "분식천국 신림점")).toContain("고객이 취소");
  });

  it("목록과 상관없는 실패(서버 오류·연결 끊김)는 표 위에 알리지 않는다", () => {
    expect(staleAssignNotice("INTERNAL_ERROR", "이식당 님")).toBeNull();
    expect(staleAssignNotice("NETWORK_ERROR", "이식당 님")).toBeNull();
  });
});
