"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArticleApi } from "../api/articleApi";
import type { ArticleDto } from "./dto/articleDto";

// 관리 화면에서 저장하면 all 로 고객 목록까지 다시 읽는다
export const articleKeys = {
  all: ["article"] as const,
  noticeList: (params: ArticleDto.PageParams) =>
    [...articleKeys.all, "notice-list", params] as const,
  notice: (id: number) => [...articleKeys.all, "notice", id] as const,
  faqList: (params: ArticleDto.FaqParams) => [...articleKeys.all, "faq-list", params] as const,
  adminList: (board: ArticleDto.Board, page: number) =>
    [...articleKeys.all, "admin-list", board, page] as const,
  adminDetail: (board: ArticleDto.Board, id: number) =>
    [...articleKeys.all, "admin-detail", board, id] as const,
};

export const useNotices = (params: ArticleDto.PageParams) =>
  useQuery({
    queryKey: articleKeys.noticeList(params),
    queryFn: () => ArticleApi.noticeList(params),
    placeholderData: keepPreviousData,
  });

export const useNotice = (id: number) =>
  useQuery({ queryKey: articleKeys.notice(id), queryFn: () => ArticleApi.notice(id) });

export const useFaqs = (params: ArticleDto.FaqParams) =>
  useQuery({
    queryKey: articleKeys.faqList(params),
    queryFn: () => ArticleApi.faqList(params),
    placeholderData: keepPreviousData,
  });

export const useAdminArticles = (board: ArticleDto.Board, page: number) =>
  useQuery({
    queryKey: articleKeys.adminList(board, page),
    queryFn: () => ArticleApi.adminList(board, page),
    placeholderData: keepPreviousData,
  });

// 고칠 글은 열 때마다 새로 읽는다. 전에 읽은 내용으로 칸을 채우면 다른 직원이 고친 것을 덮어쓴다
export const useAdminArticle = (board: ArticleDto.Board, id: number) =>
  useQuery({
    queryKey: articleKeys.adminDetail(board, id),
    queryFn: () => ArticleApi.adminDetail(board, id),
    gcTime: 0,
  });
