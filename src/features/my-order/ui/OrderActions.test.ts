import { isValidElement, type ReactElement } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import { estimateKeys } from "@/entities/estimate";
import RefundAccountFields from "./RefundAccountFields";
import ClaimForm from "./ClaimForm";
import OrderActions from "./OrderActions";

// 노드에서 버튼의 속성과 처리 함수를 확인한다.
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
        state[index] = typeof next === "function" ? next(state[index]) : next;
      },
    ];
  },
}));
type Props = {
  children?: unknown;
  "aria-label"?: string;
  maxLength?: number;
  disabled?: boolean;
  onClick: () => void;
  onChange: (value: unknown) => void;
  result?: object;
  order?: object;
};
type Element = ReactElement<Props>;
function nodes(tree: unknown): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!isValidElement<Props>(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}
function child(element: Element) {
  const render = element.type as (props: Props) => Element;
  return render(element.props);
}
function draw(render: () => Element) {
  cursor = 0;
  return nodes(render());
}
const buttons = (elements: Element[]) =>
  elements.filter((e) => e.type === "button").map((e) => e.props);
const button = (elements: Element[], name: string) =>
  buttons(elements).find((p) => p["aria-label"] === name || p.children === name)!;
const router = { replace: vi.fn(), push: vi.fn() };
const client = {
  cancelQueries: vi.fn(),
  invalidateQueries: vi.fn(),
  setQueryData: vi.fn(),
  fetchQuery: vi.fn(),
};
const mutation = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => client,
  useMutation: (options: unknown) => mutation(options),
}));
vi.mock("@/shared/lib", async (original) => ({
  ...(await original<typeof import("@/shared/lib")>()),
  useRedirectWhenNotCustomer: () => false,
  useLeaveGuard: () => ({ navigate: router.push }),
  toast: vi.fn(),
}));
const api = { claim: vi.fn(), recart: vi.fn() };
const order = {
  id: 7,
  orderType: "CART",
  cancelable: true,
  paymentMethod: "VIRTUAL_ACCOUNT",
  items: [{ id: 1, claimableQty: 3, unitPrice: 100 }],
};
vi.mock("@/entities/order", async (original) => ({
  ...(await original<typeof import("@/entities/order")>()),
  get OrderApi() {
    return api;
  },
  useMyOrder: () => ({ data: order }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  state.length = 0;
  mutation.mockReturnValue({});
});

const claim = () => draw(() => child(ClaimForm({ id: 7, memberName: "가" }) as Element));
it("신청 실패 뒤에는 다시 신청할 수 있고 성공 뒤에는 막는다", async () => {
  buttons(claim())[1].onClick();
  buttons(claim())[3].onClick();
  for (const input of claim().filter((e) => e.type === "input"))
    input.props.onChange({ target: { checked: true } });
  claim()
    .find((e) => e.type === "textarea")!
    .props.onChange({ target: { value: "설명" } });
  api.claim
    .mockRejectedValueOnce(
      new ApiError(400, "VALIDATION_ERROR", "오류", [
        { field: "items[0].quantity", message: "수량 오류" },
      ]),
    )
    .mockResolvedValueOnce(order);
  await button(claim(), "신청하기").onClick();
  expect(button(claim(), "신청하기").disabled).toBe(false);
  await button(claim(), "신청하기").onClick();
  expect(router.push).toHaveBeenCalledWith("/my/order/7");
  expect(button(claim(), "신청하기").disabled).toBe(true);
});
const actions = () =>
  draw(() =>
    OrderActions({
      order: order as unknown as Parameters<typeof OrderActions>[0]["order"],
      layout: "list",
      memberName: "",
    })!,
  );
it("같은 이름의 규격을 구분하고 일부만 담은 품목은 한 줄로 합친다", async () => {
  const a = { orderItemId: 1, itemName: "가", spec: "대" };
  api.recart.mockResolvedValue({
    added: [{ ...a, quantity: 2 }],
    skipped: [
      { ...a, reason: "QTY_REDUCED" },
      { ...a, orderItemId: 2, spec: "소", reason: "UNAVAILABLE" },
    ],
  });
  await button(actions(), "장바구니 담기").onClick();
  const rows = nodes(child(actions().find((e) => e.props.result)!)).filter((e) => e.type === "li");
  expect(rows).toHaveLength(2);
  expect(JSON.stringify(rows[0])).toMatch(/대.*2개 담음/);
  expect(JSON.stringify(rows[1])).toMatch(/소.*구매할 수 없음/);
});
it("견적 주문 취소 성공 시 고객 견적 목록과 상세 캐시를 무효화한다", async () => {
  client.fetchQuery.mockResolvedValue({ ...order, orderType: "ESTIMATE" });
  await button(actions(), "주문 취소").onClick();
  child(actions().find((e) => e.props.order)!);
  mutation.mock.calls[0][0].onSuccess(order);
  expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: estimateKeys.all });
});

it("환불 계좌 번호를 붙여넣으면 길이 제한 없이 숫자만 남긴다", () => {
  const onChange = vi.fn();
  const value = { bankCode: "", accountNo: "", holder: "" };
  const view = nodes(RefundAccountFields({ value, onChange }));
  const input = view.find((node) => node.props["aria-label"] === "계좌 번호")!.props;
  expect(input.maxLength).toBeUndefined();
  input.onChange({ target: { value: "12345-67890 12345-67890" } });
  expect(onChange).toHaveBeenCalledWith({ ...value, accountNo: "12345678901234567890" });
});
