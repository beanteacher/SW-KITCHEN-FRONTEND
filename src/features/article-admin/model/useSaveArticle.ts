"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArticleApi, type ArticleDto, articleKeys } from "@/entities/article";

// id 가 없으면 새 글. 저장하면 관리 목록과 고객 목록을 함께 다시 읽는다
export function useSaveArticle(board: ArticleDto.Board, id?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ArticleDto.SaveBody) =>
      id === undefined ? ArticleApi.create(board, body) : ArticleApi.update(board, id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: articleKeys.all }),
  });
}
