import { expect, it } from "vitest";
import { checkEnvironment, development } from "./e2e/helpers/local";

const isolated = {
  E2E_BASE_URL: "http://localhost:3100",
  E2E_MYSQL: "test-mysql",
  E2E_S3: "test-s3",
  E2E_STORAGE_ORIGIN: "http://localhost:4567/",
  E2E_BACKUP_DIR: "/tmp/test-backup",
};

it("설정이 없거나 다섯 값을 모두 분리하면 허용한다", () => {
  expect(() => checkEnvironment({})).not.toThrow();
  expect(() => checkEnvironment(isolated)).not.toThrow();
  expect(() => checkEnvironment({ ...isolated, E2E_HEADLESS: "1" })).not.toThrow();
});
it.each(Object.keys(development) as (keyof typeof development)[])(
  "%s 누락과 개발 기본값을 알린다",
  (key) => {
    for (const value of [undefined, "", development[key]]) {
      expect(() => checkEnvironment({ ...isolated, [key]: value })).toThrow(key);
    }
    expect(() => checkEnvironment({ E2E_HEADLESS: "1" })).toThrow(key);
  },
);

it("개발 환경과 분리하지 않은 변수들을 이유와 함께 알린다", () => {
  expect(() =>
    checkEnvironment({ ...isolated, E2E_MYSQL: "", E2E_S3: development.E2E_S3 }),
  ).toThrow(
    new Error(
      "따로 띄운 환경에서 돌리려면 개발 환경과 다른 값을 모두 주어야 합니다: E2E_MYSQL, E2E_S3",
    ),
  );
});
