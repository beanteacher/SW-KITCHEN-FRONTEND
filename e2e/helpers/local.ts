import { execFileSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";

// E2E 가 붙는 로컬 환경. 그냥 돌리면 개발 환경이고, 환경 변수를 주면 따로 띄운 환경에 붙는다
export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
export const MYSQL = process.env.E2E_MYSQL ?? "sw-kitchen-backend-mysql-1";
export const S3 = process.env.E2E_S3 ?? "sw-kitchen-backend-localstack-1";
export const STORAGE_ORIGIN = process.env.E2E_STORAGE_ORIGIN ?? "http://localhost:4566/";
export const BACKUP_DIR = process.env.E2E_BACKUP_DIR ?? join(homedir(), "sw-kitchen-db-backup");
export const DB = ["-usw_kitchen", "-psw_kitchen", "sw_kitchen"];

// 화면으로 만들 수 없는 상태(지난 입금 기한, 본인확인을 마친 고객)를 로컬 DB 에 바로 넣는다
export const runSql = (sql: string) =>
  execFileSync("docker", ["exec", "-i", MYSQL, "mysql", "--default-character-set=utf8mb4", ...DB], {
    input: sql,
    stdio: ["pipe", "ignore", "ignore"],
  });
