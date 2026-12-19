import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { test } from "@playwright/test";

// E2E 를 돌리기 전에 로컬 DB·로컬 S3 의 시나리오 데이터를 비운다. 시나리오가 끝나면 늘 같은 한 벌만 남는다.
// 지우기 전에 DB 를 백업하고 자동 백업은 최근 3개만 남긴다.
// 남기는 것: 관리자 admin, 카카오 고객(본인확인 정보·연결 계정), 개인정보 열람 기록. 주문·장바구니·배송지는 지운다
// 로컬 도커(MySQL·LocalStack)에서만 돈다. 컨테이너가 없으면 아무것도 지우지 않고 멈춘다
const MYSQL = "sw-kitchen-backend-mysql-1";
const S3 = "sw-kitchen-backend-localstack-1";
const DB = ["-usw_kitchen", "-psw_kitchen", "sw_kitchen"];
const BACKUP_DIR = join(homedir(), "sw-kitchen-db-backup");
const KEEP_BACKUPS = 3;

const RESET_SQL = `
START TRANSACTION;
DELETE FROM sales_order_refund;
DELETE FROM sales_order_claim_item;
DELETE FROM sales_order_claim;
DELETE FROM sales_order_status_history;
DELETE FROM sales_order_item;
DELETE FROM sales_order;
DELETE FROM sales_order_no_sequence;
DELETE FROM cart_item;
DELETE FROM cart;
DELETE FROM delivery_address;
DELETE FROM estimate_item;
DELETE FROM estimate;
DELETE FROM estimate_request_file;
DELETE FROM estimate_request;
DELETE FROM option_image;
DELETE FROM product_detail_image;
DELETE FROM product_image;
DELETE FROM product_material;
DELETE FROM product_spec;
DELETE FROM product_option;
DELETE FROM product;
DELETE FROM product_code_sequence;
DELETE FROM category WHERE parent_id IS NOT NULL;
DELETE FROM category;
DELETE FROM refresh_token WHERE account_id IN (SELECT id FROM (SELECT id FROM account WHERE role = 'STAFF' OR (role = 'ADMIN' AND user_id <> 'admin')) staff);
DELETE FROM account_identity WHERE account_id IN (SELECT id FROM (SELECT id FROM account WHERE role = 'STAFF' OR (role = 'ADMIN' AND user_id <> 'admin')) staff);
DELETE FROM account WHERE role = 'STAFF' OR (role = 'ADMIN' AND user_id <> 'admin');
COMMIT;
`;

const run = (args: string[], input?: string) =>
  execFileSync("docker", args, { input, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });

test("시나리오 데이터를 비우고 시작한다", () => {
  const running = run(["ps", "--format", "{{.Names}}"]).split("\n");
  if (!running.includes(MYSQL) || !running.includes(S3)) {
    throw new Error(`로컬 도커(${MYSQL}, ${S3})가 떠 있지 않아 비우지 않았습니다`);
  }

  // 백업 (최근 3개만 남긴다)
  mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
  writeFileSync(
    join(BACKUP_DIR, `e2e-auto-${stamp}.sql`),
    run(["exec", MYSQL, "mysqldump", "--no-tablespaces", "--default-character-set=utf8mb4", ...DB]),
  );
  readdirSync(BACKUP_DIR)
    .filter((file) => file.startsWith("e2e-auto-"))
    .sort()
    .slice(0, -KEEP_BACKUPS)
    .forEach((file) => rmSync(join(BACKUP_DIR, file)));

  run(["exec", "-i", MYSQL, "mysql", "--default-character-set=utf8mb4", ...DB], RESET_SQL);
  // 지운 제품·견적의 사진·첨부 (로컬 S3)
  for (const prefix of ["products", "estimates"]) {
    run([
      "exec",
      S3,
      "awslocal",
      "s3",
      "rm",
      `s3://sw-kitchen/${prefix}`,
      "--recursive",
      "--quiet",
    ]);
  }
});
