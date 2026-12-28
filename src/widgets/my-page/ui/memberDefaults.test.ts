import { expect, it, vi } from "vitest";
import { ClaimPage } from "./MyOrderPages";
const info = vi.fn();
vi.mock("@/features/my-page", () => ({ useMyInfo: () => info() }));

it("회원 조회가 끝나면 예금주를 채우고 실패해도 신청 화면을 연다", () => {
  info.mockReturnValue({ isPending: true });
  expect(ClaimPage({ id: 1 }).props).toEqual({ message: "불러오는 중…" });
  info.mockReturnValue({ data: { name: "가" } });
  expect(ClaimPage({ id: 1 }).props.memberName).toBe("가");
  info.mockReturnValue({ isPending: false, isError: true });
  expect(ClaimPage({ id: 1 }).props.memberName).toBe("");
});
