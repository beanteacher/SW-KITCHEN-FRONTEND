"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toApiError } from "@/shared/api";
import { toast, useHydrated } from "@/shared/lib";
import { AuthApi } from "../api/authApi";

// 쿼리 키 팩토리
export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

// 서버는 로그인 쿠키 없이 그려서 내 정보를 모른다. 서버 화면에 붙이는 동안 브라우저가 먼저 받은 내 정보로 다르게 그리면
// 화면이 어긋났다는 오류가 나므로, 붙이는 동안은 서버처럼 "아직 모름"으로 보이고 다 붙인 뒤 실제 값을 쓴다
export const useMe = () => {
  const hydrated = useHydrated();
  const query = useQuery({
    queryKey: authKeys.me(),
    queryFn: AuthApi.me,
    retry: false,
  });
  if (hydrated) return query;
  return {
    ...query,
    data: undefined,
    error: null,
    isPending: true,
    status: "pending",
  } as typeof query;
};

export const useLogout = () => {
  return useMutation({
    mutationFn: AuthApi.logout,
    // 이미 로그인이 풀린 경우에도 첫 화면으로 간다
    // 페이지를 새로 불러온다. 화면 안에서 옮기면 Next 가 숨겨 둔 관리 화면이 내 정보를 다시 묻다가 401 을 받아
    // 로그인 화면으로 보내 버리고, 숨긴 화면의 입력값도 메모리에 남는다
    onSettled: (_, error) => {
      if (error && toApiError(error).status !== 401) {
        toast("로그아웃하지 못했습니다. 다시 시도해 주세요.", "error");
        return;
      }
      window.location.replace("/product/new");
    },
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: AuthApi.login,
    // 로그인 응답에 내 정보가 들어 있으니 다시 묻지 않고 그대로 넣어 둔다
    onSuccess: ({ id, userId, name, role }) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), { id, userId, name, role });
    },
  });
};
