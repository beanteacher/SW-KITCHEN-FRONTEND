import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CURRENT_POLICY } from "./currentPolicy";

describe("약관·동의 본문", () => {
  it.each(Object.entries(CURRENT_POLICY))(
    "%s: 버전은 시행일 모양이고 파일 이름과 같다",
    (kind, policy) => {
      expect(policy.version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(readdirSync(join(__dirname, "../content", kind))).toContain(`${policy.version}.ts`);
    },
  );

  it.each(Object.entries(CURRENT_POLICY))("%s: 표의 줄마다 머리와 칸 수가 같다", (_, policy) => {
    for (const block of policy.parts.flatMap((part) => part.blocks)) {
      if (typeof block === "string" || Array.isArray(block)) continue;
      for (const row of block.rows) expect(row).toHaveLength(block.head.length);
    }
  });
});
