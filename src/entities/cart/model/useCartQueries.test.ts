import { QueryClient, useQueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import { cartKeys, useSetCart } from "./useCartQueries";
import type { CartDto } from "./dto/cartDto";

vi.mock("@tanstack/react-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-query")>()),
  useQueryClient: vi.fn(),
}));

it("먼저 보낸 조회가 늦게 끝나도 담은 결과가 남는다", async () => {
  const client = new QueryClient();
  vi.mocked(useQueryClient).mockReturnValue(client);
  const old = Promise.withResolvers<CartDto.Cart>();
  const pending = client.prefetchQuery({ queryKey: cartKeys.all, queryFn: () => old.promise });
  const added = { items: [{ productOptionId: 1, quantity: 2 } as CartDto.Item] };
  useSetCart()(added);
  old.resolve({ items: [] });
  await pending;
  expect(client.getQueryData(cartKeys.all)).toEqual(added);
  client.clear();
});
