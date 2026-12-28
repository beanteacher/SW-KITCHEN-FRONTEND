// 글자는 문단, 배열은 목록, head·rows 는 표
export type PolicyBlock = string | string[] | { head: string[]; rows: string[][] };

export interface PolicyDocument {
  name: string;
  // 시행일 YYYY-MM-DD
  version: string;
  parts: { title: string; blocks: PolicyBlock[] }[];
}
