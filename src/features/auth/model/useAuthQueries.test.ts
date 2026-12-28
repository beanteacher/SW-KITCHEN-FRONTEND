import { afterEach, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api";
import { toast } from "@/shared/lib";
import { useLogout } from "./useAuthQueries";

vi.mock("@/shared/lib", () => ({ toast: vi.fn() }));
const mutation = vi.fn();
vi.mock("@tanstack/react-query", () => ({ useMutation: (options: unknown) => mutation(options) }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([null, new ApiError(401, "", ""), new ApiError(500, "", ""), new TypeError()])(
  "로그아웃 성공과 인증 만료 때만 이동한다 (%s)",
  (error) => {
    const replace = vi.fn();
    vi.stubGlobal("window", { location: { replace } });
    useLogout();
    mutation.mock.calls[0][0].onSettled(undefined, error);
    if (!error || (error instanceof ApiError && error.status === 401)) {
      expect(replace).toHaveBeenCalledWith("/product/new");
      expect(toast).not.toHaveBeenCalled();
    } else {
      expect(replace).not.toHaveBeenCalled();
      expect(toast).toHaveBeenCalledWith("로그아웃하지 못했습니다. 다시 시도해 주세요.", "error");
    }
  },
);
