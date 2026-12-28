import { expect, it, vi } from "vitest";
import { StatusView } from "@/shared/ui";
import EstimateWriteForm from "./EstimateWriteForm";
import EstimateWritePage from "./EstimateWritePage";

const query = vi.fn();
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "7" }) }));
vi.mock("@/entities/estimate", () => ({ useAdminEstimate: () => query() }));
vi.mock("./EstimateWriteForm", () => ({ default: vi.fn() }));

it("받아 둔 견적이 있으면 새로 받는 동안만 기다리고 요청이 없으면 폼을 연다", () => {
  const data = { id: 7, status: "ASSIGNED" };
  const cached = { data, isPending: false, isFetchedAfterMount: false };
  const props = { renderProductPicker: vi.fn() };

  query.mockReturnValue({ ...cached, isFetching: true });
  expect(EstimateWritePage(props).type).toBe(StatusView);

  query.mockReturnValue({ ...cached, isFetching: false });
  const form = EstimateWritePage(props);
  expect(form.type).toBe(EstimateWriteForm);
  expect(form.props.detail).toBe(data);
});
