import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

// E2E 가 붙는 로컬 환경. 그냥 돌리면 개발 환경이고, 환경 변수를 주면 따로 띄운 환경에 붙는다
export const development = {
  E2E_BASE_URL: "http://localhost:3000",
  E2E_MYSQL: "sw-kitchen-backend-mysql-1",
  E2E_S3: "sw-kitchen-backend-localstack-1",
  E2E_STORAGE_ORIGIN: "http://localhost:4566/",
  E2E_BACKUP_DIR: join(homedir(), "sw-kitchen-db-backup"),
};

// 개발 DB·S3를 지우지 않도록 분리한 환경의 설정을 모두 확인한다
export function checkEnvironment(env: Record<string, string | undefined>) {
  const keys = Object.keys(development) as (keyof typeof development)[];
  if (env.E2E_HEADLESS === undefined && keys.every((key) => env[key] === undefined)) return;
  const invalid = keys.filter((key) => {
    const value = env[key]?.trim().replace(/\/+$/, "");
    return !value || value === development[key].replace(/\/+$/, "");
  });
  if (invalid.length) {
    throw new Error(
      `따로 띄운 환경에서 돌리려면 개발 환경과 다른 값을 모두 주어야 합니다: ${invalid.join(", ")}`,
    );
  }
}

export const BASE_URL = process.env.E2E_BASE_URL ?? development.E2E_BASE_URL;
export const MYSQL = process.env.E2E_MYSQL ?? development.E2E_MYSQL;
export const S3 = process.env.E2E_S3 ?? development.E2E_S3;
export const STORAGE_ORIGIN = process.env.E2E_STORAGE_ORIGIN ?? development.E2E_STORAGE_ORIGIN;
export const BACKUP_DIR = process.env.E2E_BACKUP_DIR ?? development.E2E_BACKUP_DIR;
export const DB = ["-usw_kitchen", "-psw_kitchen", "sw_kitchen"];

// 화면으로 만들 수 없는 상태(지난 입금 기한, 본인확인을 마친 고객)를 로컬 DB 에 바로 넣는다
export const runSql = (sql: string) =>
  execFileSync("docker", ["exec", "-i", MYSQL, "mysql", "--default-character-set=utf8mb4", ...DB], {
    input: sql,
    stdio: ["pipe", "ignore", "ignore"],
  });
