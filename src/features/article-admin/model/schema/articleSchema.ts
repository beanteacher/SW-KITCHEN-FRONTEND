import { z } from "zod";
import type { ArticleDto } from "@/entities/article";
import { ARTICLE_BOARD } from "../../lib/articleBoard";

export * as ArticleSchema from "./articleSchema";

export const TITLE_MAX = 200;
export const BODY_MAX = 10000;

// 숨김으로 등록할 때도 두 칸 모두 필수다. 공백·줄바꿈만 있으면 빈칸이다
export const formSchema = (board: ArticleDto.Board) => {
  const { titleLabel, bodyLabel } = ARTICLE_BOARD[board];
  const required = (label: string) =>
    z.string().refine((value) => value.trim() !== "", `${label}을 입력해 주세요.`);
  return z.object({
    title: required(titleLabel).max(TITLE_MAX, `${titleLabel}은 200자 이하입니다.`),
    body: required(bodyLabel).max(BODY_MAX, `${bodyLabel}은 10,000자 이하입니다.`),
    published: z.boolean(),
  });
};

export type FormValues = ArticleDto.SaveBody;

// 새 글은 실수로 공개하지 않게 숨김으로 시작한다
export const EMPTY: FormValues = { title: "", body: "", published: false };

export const toSaveBody = ({ title, ...rest }: FormValues): ArticleDto.SaveBody => ({
  title: title.trim(),
  ...rest,
});
