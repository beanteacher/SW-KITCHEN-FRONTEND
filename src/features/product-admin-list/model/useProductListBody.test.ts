import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { useProductListBody } from "./useProductListBody";

const state: unknown[] = [];
let cursor = 0;
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState(initial: unknown) {
    const index = cursor++;
    if (!(index in state)) state[index] = initial;
    return [
      state[index],
      (next: unknown) => {
        state[index] = next;
      },
    ];
  },
}));
const mutate = vi.fn();
const products = [{ id: 1 }, { id: 2 }, { id: 31 }];
vi.mock("@/entities/product", () => ({
  useAdminProducts: () => ({ data: { content: products } }),
}));
vi.mock("./useProductAdminListQueries", () => ({ useDeleteProducts: () => ({ mutate }) }));
vi.mock("@/shared/lib", () => ({ toast: vi.fn() }));

function render() {
  cursor = 0;
  return TestBody();
}
function TestBody() {
  return useProductListBody({ page: 0, size: 20 });
}
beforeEach(() => {
  state.length = 0;
  vi.clearAllMocks();
});
function confirmDelete(count: number) {
  for (const item of products.slice(-count)) render().handleTogglePick(item.id);
  render().handleDelete();
  render().alert?.onConfirm?.();
  return mutate.mock.calls[0][1];
}
const blocked = { id: 31, name: "작업대", code: "PRODUCT_IN_USE", message: "잡아 둔 수량 있음" };
it("모두 삭제하면 개수를 짧게 알린다", () => {
  confirmDelete(3).onSuccess({ deletedCount: 3, failedCount: 0, failed: [] });
  expect(toast).toHaveBeenCalledWith("제품 3개를 삭제했습니다.");
  expect(render().alert).toBeNull();
  expect(render().picked.size).toBe(0);
});
it("일부만 삭제하면 삭제 수와 실패 이유를 보여 준다", () => {
  confirmDelete(3).onSuccess({ deletedCount: 2, failedCount: 1, failed: [blocked] });
  const { alert, picked } = render();
  expect(alert?.title).toBe("일부만 삭제했습니다");
  const body = renderToStaticMarkup(alert?.message);
  expect(body).toContain("제품 2개를 삭제했습니다. 1개는 삭제하지 못했습니다.");
  expect(body).toContain("작업대");
  expect(body).toContain(blocked.message);
  expect(picked.size).toBe(0);
  expect(toast).not.toHaveBeenCalled();
});
it("하나도 삭제하지 못하면 이름이 없는 제품을 번호로 보여 주고 선택을 푼다", () => {
  confirmDelete(1).onSuccess({
    deletedCount: 0,
    failedCount: 1,
    failed: [{ id: 31, name: null, code: "PRODUCT_NOT_FOUND", message: "이미 삭제된 제품" }],
  });
  const { alert, picked } = render();
  expect(alert?.title).toBe("삭제 불가");
  const body = renderToStaticMarkup(alert?.message);
  expect(body).toContain("1개는 삭제하지 못했습니다.");
  expect(body).not.toContain("0개");
  expect(body).toContain("#31");
  expect(body).toContain("이미 삭제된 제품");
  expect(picked.size).toBe(0);
});
it("서버 오류는 선택을 유지하고 삭제 줄에 남긴다", () => {
  confirmDelete(1).onError(new ApiError(500, "INTERNAL_ERROR", "서버 오류"));
  expect(render().deleteError).toBe("서버 오류");
  expect(render().alert).toBeNull();
  expect(render().picked.size).toBe(1);
});
