import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api";
import { completeFailure, shortLineMessage } from "./completeFailure";

describe("견적 완료 실패 읽기", () => {
  it("남은 수량이 모자라면 표 위 안내와 함께 몇 번째 줄이 몇 개 남았는지 준다", () => {
    const error = new ApiError(409, "ESTIMATE_STOCK_SHORT", "남은 수량이 모자란 품목이 있습니다.", [
      { field: "items[3].quantity", message: "남은 수량 1" },
      { field: "items[0].quantity", message: "남은 수량 0" },
    ]);

    const failure = completeFailure(error);

    expect(failure?.notice).toBe(
      "남은 수량이 모자란 품목이 있어 견적 완료하지 못했습니다. 아무것도 저장하지 않았습니다. 아래 빨간 줄의 수량을 줄이거나 빼 주세요.",
    );
    expect(failure?.remaining).toEqual({ 3: 1, 0: 0 });
    expect(failure?.reload).toBe(false);
  });

  it("다른 사람이 먼저 완료했으면 다시 불러오라고 안내한다", () => {
    const failure = completeFailure(
      new ApiError(409, "ESTIMATE_MODIFIED", "다른 곳에서 먼저 수정했습니다."),
    );

    expect(failure?.notice).toContain("먼저 견적을 완료했습니다");
    expect(failure?.notice).toContain("다시 불러오면 고친 내용은 사라집니다");
    expect(failure?.remaining).toEqual({});
    expect(failure?.reload).toBe(true);
  });

  it("그 밖의 실패(입력 오류·서버 오류·연결 끊김)는 이 함수가 다루지 않는다", () => {
    expect(
      completeFailure(new ApiError(400, "INVALID_INPUT", "입력값이 올바르지 않습니다.")),
    ).toBeNull();
    expect(
      completeFailure(new ApiError(0, "NETWORK_ERROR", "서버에 연결하지 못했습니다.")),
    ).toBeNull();
  });

  it("수량이 모자란 줄 아래 글씨는 남은 수량과 할 일을 쓴다", () => {
    expect(shortLineMessage(1)).toBe(
      "판매 가능 수량이 1개입니다. 수량을 1 이하로 줄이거나 빼 주세요.",
    );
    expect(shortLineMessage(0)).toBe("판매 가능 수량이 없습니다. 이 품목을 빼 주세요.");
  });
});
