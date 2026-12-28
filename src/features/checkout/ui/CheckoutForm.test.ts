import { isValidElement, type ReactElement } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { deliveryAddressKeys } from "@/entities/delivery-address";
import CheckoutForm, { type CheckoutTarget } from "./CheckoutForm";
import OrderComplete from "./OrderComplete";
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
  useEffect(run: () => void, deps: unknown[]) {
    const index = cursor++;
    const last = state[index] as unknown[] | undefined;
    if (!last || deps.some((value, i) => !Object.is(value, last[i]))) run();
    state[index] = deps;
  },
}));
type Props = {
  children?: unknown;
  onSubmit: (data: unknown) => void;
};
type Element = ReactElement<Props>;
function nodes(tree: unknown): Element[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!isValidElement<Props>(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}
function draw(render: () => Element) {
  cursor = 0;
  return nodes(render());
}
const router = { replace: vi.fn(), push: vi.fn() };
const client = { invalidateQueries: vi.fn(), setQueryData: vi.fn() };
const guard = vi.hoisted(() => vi.fn(() => ({ finish: vi.fn() })));
const fields = new Set<string>();
const payment = vi.fn(() => "closed");
const query = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => client,
  useQuery: () => query(),
}));
vi.mock("@/shared/lib", async (original) => ({
  ...(await original<typeof import("@/shared/lib")>()),
  useRedirectWhenNotCustomer: () => false,
  requestPayment: () => payment(),
  useLeaveGuard: guard,
}));
const api = { placeEstimate: vi.fn(), confirmPayment: vi.fn() };
vi.mock("@/entities/order", async (original) => ({
  ...(await original<typeof import("@/entities/order")>()),
  get OrderApi() {
    return api;
  },
}));
const setValue = vi.fn();
vi.mock("react-hook-form", () => ({
  useForm: () => ({
    watch: (key: string) => (key === "paymentMethod" ? "VIRTUAL_ACCOUNT" : fields.has(key)),
    register: vi.fn(),
    formState: {
      errors: {},
      dirtyFields: Object.fromEntries([...fields].map((field) => [field, true])),
    },
    handleSubmit: (fn: unknown) => fn,
    setValue,
  }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  state.length = 0;
  fields.clear();
  query.mockReturnValue({});
});

it("취소 주문은 완료 문구 없이 상세로 이동한다", () => {
  query.mockReturnValue({ data: { status: "CANCELED" } });
  const view = draw(() => OrderComplete({ orderId: 7 }));
  expect(router.replace).toHaveBeenCalledWith("/my/order/7");
  expect(JSON.stringify(view)).not.toContain("주문이 완료되었습니다");
});
const checkout = (target: CheckoutTarget) =>
  draw(() => CheckoutForm({ target, member: { name: "", phone: "" }, addresses: [] }));
const estimate = (revisedAt: string | null, itemType = "CUSTOM") =>
  ({
    kind: "estimate",
    detail: {
      id: 7,
      estimate: { quotedAt: "a", revisedAt, items: [{ itemType, quantity: 1, unitPrice: 100 }] },
    },
  }) as CheckoutTarget;
it("견적 변경 시 주문제작 동의만 초기화하고 체크한 값을 보낸다", async () => {
  api.placeEstimate.mockResolvedValue({});
  for (const [version, kind, checked] of [
    [null, "NEW", true],
    ["b", "CUSTOM", false],
    ["c", "CUSTOM", true],
  ] as const) {
    setValue.mockClear();
    const view = checkout(estimate(version, kind));
    checkout(estimate(version, kind));
    expect(setValue).toHaveBeenCalledTimes(1);
    expect(setValue).toHaveBeenLastCalledWith("customAgreed", kind === "NEW");
    await view[0].props.onSubmit({
      recipientName: "가",
      addressDetail: "나",
      customAgreed: checked,
    });
    expect(api.placeEstimate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        basedOn: version ?? "a",
        customAgreed: kind === "CUSTOM" && checked,
        addressDetail: "나",
      }),
    );
  }
});

it.each([true, false])("결제 확인 후 배송지 저장 여부(%s)에 따라 목록을 갱신한다", async (save) => {
  api.placeEstimate.mockResolvedValue({ orderId: 7 });
  payment.mockReturnValueOnce("done");
  api.confirmPayment.mockResolvedValue({ id: 7 });
  await checkout(estimate(null))[0].props.onSubmit({
    recipientName: "가",
    addressDetail: "나",
    save,
    saveLabel: "본사",
  });
  expect(router.replace).toHaveBeenCalledWith("/order/7/complete");
  const list = { queryKey: deliveryAddressKeys.list() };
  if (save) expect(client.invalidateQueries).toHaveBeenCalledWith(list);
  else expect(client.invalidateQueries).not.toHaveBeenCalledWith(list);
});

it("결제 확인 중 창을 닫으면 주문 내역으로 이동하며 재제출을 막는다", async () => {
  api.placeEstimate.mockResolvedValue({ orderId: 7 });
  payment.mockReturnValueOnce("done");
  api.confirmPayment.mockRejectedValueOnce(new TypeError());
  const values = { recipientName: "가", addressDetail: "나" };
  await checkout(estimate(null))[0].props.onSubmit(values);
  const view = checkout(estimate(null));
  const dialog = view.find(({ props }) => "notice" in props)?.props as Props & {
    notice: { kind: string };
    onClose: () => void;
  };
  expect(dialog.notice.kind).toBe("slow");
  dialog.onClose();
  expect(router.replace).toHaveBeenCalledWith("/my/order");
  const next = checkout(estimate(null));
  expect(
    next.some(
      ({ props }) =>
        "type" in props && props.type === "submit" && "disabled" in props && props.disabled,
    ),
  ).toBe(true);
  await next[0].props.onSubmit(values);
  expect(api.placeEstimate).toHaveBeenCalledTimes(1);
});

it("기본 배송지와 동의만 있으면 묻지 않고 배송지나 요청 사항을 직접 쓰면 묻는다", () => {
  checkout(estimate(null));
  expect(guard).toHaveBeenLastCalledWith(false);
  fields.add("customAgreed");
  fields.add("escrow");
  checkout(estimate(null));
  expect(guard).toHaveBeenLastCalledWith(false);
  fields.add("addressDetail");
  checkout(estimate(null));
  expect(guard).toHaveBeenLastCalledWith(true);
  fields.clear();
  fields.add("deliveryRequest");
  checkout(estimate(null));
  expect(guard).toHaveBeenLastCalledWith(true);
});

it("요청 사항이 있어도 결제 중과 성공 뒤에는 묻지 않는다", async () => {
  fields.add("deliveryRequest");
  api.placeEstimate.mockResolvedValue({ orderId: 7 });
  payment.mockReturnValueOnce("done");
  api.confirmPayment.mockResolvedValue({ id: 7 });
  const target = estimate(null);
  const submit = checkout(target)[0].props.onSubmit({ recipientName: "가", addressDetail: "나" });
  checkout(target);
  expect(guard).toHaveBeenLastCalledWith(false);
  await submit;
  checkout(target);
  expect(guard).toHaveBeenLastCalledWith(false);
});
