import { isValidElement } from "react";
import { expect, it, vi } from "vitest";
import StaffCancelDialog from "./StaffCancelDialog";
import { RefundValue } from "./OrderDetailView";

it.each(["TRANSFER", "CARD", "ESCROW"] as const)("%s 환불 대기와 완료를 구분한다", (method) => {
  const render = (status: "PENDING" | "DONE") =>
    JSON.stringify(
      RefundValue({
        refund: {
          id: 1,
          method,
          status,
          amount: 100,
          bankName: null,
          accountNo: null,
          holder: null,
          createdAt: "",
          completedAt: null,
        },
      }),
    );
  expect(render("PENDING")).toContain(method === "TRANSFER" ? "환불 대기" : "환불 처리 중");
  expect(render("DONE")).toContain("환불 완료");
});

const update = vi.fn();
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useState: (initial: unknown) => [initial, update],
}));

it("직원 취소 창에 계좌 번호를 붙여넣으면 길이 제한 없이 숫자만 남긴다", () => {
  type DialogProps = Parameters<typeof StaffCancelDialog>[0];
  const view = StaffCancelDialog({
    order: {
      status: "PAID",
      paymentMethod: "VIRTUAL_ACCOUNT",
      items: [],
      totalAmount: 100,
      refundedAmount: 0,
    } as unknown as DialogProps["order"],
    actions: { cancel: {} } as DialogProps["actions"],
    onClose: vi.fn(),
    onModified: vi.fn(),
  });
  type Props = {
    children?: unknown;
    "aria-label"?: string;
    maxLength?: number;
    onChange: (event: unknown) => void;
  };
  function visit(node: unknown) {
    if (Array.isArray(node)) node.forEach(visit);
    if (!isValidElement<Props>(node)) return;
    if (node.props["aria-label"] === "계좌 번호") {
      expect(node.props.maxLength).toBeUndefined();
      node.props.onChange({ target: { value: "12345-67890 12345-67890" } });
    }
    visit(node.props.children);
  }
  visit(view);
  expect(update).toHaveBeenCalledWith(
    expect.objectContaining({ accountNo: "12345678901234567890" }),
  );
});
