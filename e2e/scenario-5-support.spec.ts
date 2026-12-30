import type { Page } from "@playwright/test";
import { SECOND_STAFF } from "./data/estimates";
import {
  AS_ANSWER,
  AS_INQUIRY,
  CUSTOM_INQUIRY,
  CUSTOMER_PASSWORD,
  CUSTOMER_PASSWORD_HASH,
  CUSTOMERS,
  FAQS,
  GENERAL_INQUIRY,
  HIDDEN_NOTICE,
  LEAVING_INQUIRIES,
  NOTICE,
} from "./data/support";
import { expect, login, loginAsCustomer, loginWith, test } from "./fixtures";
import { openAdminGroup } from "./helpers/adminMenu";
import { runSql } from "./helpers/local";
import { expectToast, pick } from "./helpers/productAdmin";
import { ensureStaff } from "./helpers/staff";

// 고객센터 흐름: 직원이 공지·FAQ 를 올리고, 비회원은 그것만 읽는다. 카카오 고객이 1:1·주문제작 문의를 남기면 직원이 답변한다.
// 문의를 남긴 고객이 탈퇴하면 분쟁이 될 글만 관리자의 분쟁 기록에 남는다. 회사 안내와 약관도 읽는다.
// 만든 데이터는 남긴다
test.describe.configure({ mode: "serial", timeout: 90_000 });

const API = { "X-Requested-With": "XMLHttpRequest" };

let asInquiryId: number;

// 본인확인을 마친 고객. 생일·휴대폰 번호의 암호문은 카카오 고객의 것을 그대로 쓴다
test.beforeAll(() => {
  const ids = Object.values(CUSTOMERS);
  runSql(`
INSERT INTO account (user_id, password_hash, name, role, status, created_at, updated_at) VALUES
${ids.map(({ userId, name }) => `('${userId}', '${CUSTOMER_PASSWORD_HASH}', '${name}', 'CUSTOMER', 'ACTIVE', NOW(6), NOW(6))`).join(",\n")}
ON DUPLICATE KEY UPDATE updated_at = NOW(6);
INSERT IGNORE INTO account_identity
  (account_id, ci_hash, birth_date_enc, gender, phone_enc, terms_agreed_at, privacy_agreed_at, marketing_agreed, marketing_changed_at)
SELECT account.id, SHA2(account.user_id, 256), source.birth_date_enc, source.gender, source.phone_enc, NOW(6), NOW(6), 0, NOW(6)
FROM account JOIN (SELECT * FROM account_identity LIMIT 1) source
WHERE account.user_id IN (${ids.map(({ userId }) => `'${userId}'`).join(", ")});
`);
});

const supportMenu = (page: Page) => page.getByRole("navigation", { name: "고객센터" });
const box = (page: Page, name: string) => page.getByRole("textbox", { name });

// 옆 패널에서 글을 새로 쓴다. 새 글은 숨김으로 시작한다
async function writeArticle(
  page: Page,
  board: "공지" | "FAQ",
  article: { title: string; body: string },
  published: boolean,
) {
  const [titleLabel, bodyLabel] = board === "공지" ? ["제목", "본문"] : ["질문", "답변"];
  await page.getByRole("button", { name: `${board} 작성` }).click();
  const panel = page.getByRole("dialog", { name: `${board} 작성` });
  await expect(panel.getByRole("radio", { name: "숨김" })).toBeChecked();
  await panel.getByRole("textbox", { name: titleLabel }).fill(article.title);
  await panel.getByRole("textbox", { name: bodyLabel }).fill(article.body);
  if (published) await panel.getByRole("radio", { name: "공개" }).check();
  await panel.getByRole("button", { name: "등록" }).click();
  await expectToast(page, "등록했습니다.");
  await expect(panel).toBeHidden();
}

async function changeVisibility(page: Page, title: string, to: "공개" | "숨김") {
  await page.getByRole("button", { name: `${title} 수정` }).click();
  const panel = page.getByRole("dialog", { name: "공지 수정" });
  await panel.getByRole("radio", { name: to }).check();
  await panel.getByRole("button", { name: "저장" }).click();
  await expectToast(page, "저장했습니다.");
  await expect(panel).toBeHidden();
}

// 작성 화면에서 [등록하기] → 묻는 창의 [등록하기]
async function submitInquiry(page: Page) {
  await page.getByRole("button", { name: "등록하기" }).click();
  await page
    .getByRole("dialog", { name: "문의를 등록할까요?" })
    .getByRole("button", { name: "등록하기" })
    .click();
}

// 화면을 거치지 않고 지금 로그인한 고객의 문의를 남긴다 (화면 흐름은 다른 테스트에서 본다)
async function createInquiryByApi(
  page: Page,
  { kind, title, body }: { kind: string; title: string; body: string },
) {
  const response = await page.request.post("/api/v1/inquiry", {
    headers: API,
    data: { kind, title, body },
  });
  expect(response.ok()).toBe(true);
  return ((await response.json()) as { data: { id: number } }).data.id;
}

const answerByApi = (page: Page, id: number, answer: string) =>
  page.request.post(`/api/v1/admin/inquiry/${id}/answer`, { headers: API, data: { answer } });

test("관리자가 공지를 숨김으로 쓰고 공개하면 비회원에게 보이고, 다시 숨기면 사라진다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Farticle");

  // 빈 칸은 등록되지 않는다
  await page.getByRole("button", { name: "공지 작성" }).click();
  const panel = page.getByRole("dialog", { name: "공지 작성" });
  await panel.getByRole("button", { name: "등록" }).click();
  await expect(panel.getByText("제목을 입력해 주세요.")).toBeVisible();
  await expect(panel.getByText("본문을 입력해 주세요.")).toBeVisible();
  await expect(panel.getByRole("textbox", { name: "제목" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();

  await writeArticle(page, "공지", HIDDEN_NOTICE, false);
  await writeArticle(page, "공지", NOTICE, true);
  const row = page.getByRole("row").filter({ hasText: HIDDEN_NOTICE.title });
  await expect(row).toContainText("숨김");

  await page.goto("/support/notice");
  await expect(page.getByRole("button", { name: NOTICE.title })).toBeVisible();
  await expect(page.getByText(HIDDEN_NOTICE.title)).toHaveCount(0);

  // 나중에 공개한 글이 위에 온다
  await page.goto("/admin/article");
  await changeVisibility(page, HIDDEN_NOTICE.title, "공개");
  await page.goto("/support/notice");
  const titles = page.getByRole("main").getByRole("heading", { level: 2 });
  await expect(titles).toHaveCount(2);
  await expect(titles.first()).toContainText(HIDDEN_NOTICE.title);
  await expect(titles.last()).toContainText(NOTICE.title);

  await page.goto("/admin/article");
  await changeVisibility(page, HIDDEN_NOTICE.title, "숨김");
  await page.goto("/support/notice");
  await expect(titles).toHaveCount(1);
});

test("담당자가 자주 묻는 질문을 올리면, 비회원이 답변에 있는 낱말로 찾는다", async ({ page }) => {
  await login(page);
  await ensureStaff(page, SECOND_STAFF);
  await loginWith(
    page,
    SECOND_STAFF.userId,
    SECOND_STAFF.password,
    "/login?redirect=%2Fadmin%2Farticle",
  );
  await page.getByRole("link", { name: "자주 묻는 질문" }).click();
  for (const faq of FAQS) await writeArticle(page, "FAQ", faq, true);

  await page.context().clearCookies();
  await page.goto("/support/faq");
  const [estimate, parking] = FAQS.map(({ title }) => page.getByRole("button", { name: title }));
  const search = page.getByRole("searchbox", { name: "질문 또는 답변 검색" });
  await expect(estimate).toBeVisible();

  await search.fill("매장 앞 공간");
  await search.press("Enter");
  await expect(estimate).toBeHidden();
  await parking.click();
  await expect(page.getByText(FAQS[1].body)).toBeVisible();

  await search.fill("없는 낱말");
  await search.press("Enter");
  await expect(page.getByText("검색 결과가 없습니다.")).toBeVisible();
  await search.fill("");
  await expect(estimate).toBeVisible();
  await expect(parking).toBeVisible();
});

test("비회원 고객센터는 공지사항과 자주 묻는 질문만 보이고, 문의 주소를 열면 로그인으로 간다", async ({
  page,
}) => {
  await page.goto("/support/notice");
  await expect(supportMenu(page).getByRole("link")).toHaveText(["공지사항", "자주 묻는 질문"]);
  await expect(page.getByRole("main").getByRole("link", { name: /^\d[\d-]+$/ })).toHaveAttribute(
    "href",
    /^tel:/,
  );

  // 제목은 키보드로도 펼치고 접는다. 글은 태그가 아니라 글자 그대로 보인다
  const notice = page.getByRole("button", { name: NOTICE.title });
  await notice.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("<b>급한 문의</b>는 1:1 문의에 남겨 주세요.")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(notice).toHaveAttribute("aria-expanded", "false");

  for (const path of ["/support/inquiry", "/support/custom-inquiry/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?redirect=${encodeURIComponent(path)}$`));
  }
});

test("고객이 A/S 문의를 쓰면 빈칸과 나가기를 확인하고, 등록하면 답변 대기로 보인다", async ({
  page,
}) => {
  await loginAsCustomer(page, "/support/inquiry");
  await expect(supportMenu(page).getByRole("link")).toHaveCount(5);
  await expect(page.getByText("등록한 문의가 없습니다.")).toBeVisible();
  await page.getByRole("link", { name: "글쓰기" }).click();

  await box(page, "제목").fill("   ");
  await page.getByRole("button", { name: "등록하기" }).click();
  await expect(page.getByText("문의 종류를 선택해 주세요.")).toBeVisible();
  await expect(page.getByText("제목을 입력해 주세요.")).toBeVisible();
  await expect(page.getByText("내용을 입력해 주세요.")).toBeVisible();

  await page.getByRole("radio", { name: "A/S" }).click();
  await expect(page.getByText(/A\/S 문의로는 수리·반품·교환이 접수되지 않습니다/)).toBeVisible();
  await box(page, "제목").fill(AS_INQUIRY.title);
  await box(page, "내용").fill(AS_INQUIRY.body);

  await page.getByRole("link", { name: "취소" }).click();
  const leave = page.getByRole("dialog", { name: "작성을 그만둘까요?" });
  await leave.getByRole("button", { name: "계속 작성" }).click();
  await expect(box(page, "제목")).toHaveValue(AS_INQUIRY.title);

  await submitInquiry(page);
  await expectToast(page, "문의를 등록했습니다.");
  await expect(page).toHaveURL(/\/support\/inquiry\/\d+$/);
  asInquiryId = Number(page.url().split("/").pop());
  await expect(page.getByRole("heading", { name: AS_INQUIRY.title, level: 1 })).toBeVisible();
  await expect(page.getByText("<b>문은 잘 닫힙니다.</b>")).toBeVisible();
  await expect(page.getByText("답변을 준비하고 있습니다.")).toBeVisible();

  await page.getByRole("link", { name: "목록으로" }).click();
  const rows = page.getByRole("row").filter({ hasText: AS_INQUIRY.title });
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("답변 대기");
});

test.describe("문의 등록 실패", () => {
  test.use({ expectedConsoleErrors: [/status of 500/] });

  test("등록하다 서버 오류가 나면 쓴 글을 그대로 두고, 다시 누르면 등록된다", async ({ page }) => {
    await loginAsCustomer(page, "/support/inquiry/new");
    await page.getByRole("radio", { name: "일반" }).click();
    await box(page, "제목").fill(GENERAL_INQUIRY.title);
    await box(page, "내용").fill(GENERAL_INQUIRY.body);

    await page.route("**/api/v1/inquiry", (route) =>
      route.fulfill({ status: 500, json: { success: false, code: "INTERNAL_ERROR", message: "" } }),
    );
    await submitInquiry(page);
    await expect(
      page.getByText("문의를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeVisible();
    await expect(box(page, "제목")).toHaveValue(GENERAL_INQUIRY.title);
    await expect(box(page, "내용")).toHaveValue(GENERAL_INQUIRY.body);

    await page.unroute("**/api/v1/inquiry");
    await submitInquiry(page);
    await expectToast(page, "문의를 등록했습니다.");
    await expect(page).toHaveURL(/\/support\/inquiry\/\d+$/);
  });
});

test("고객이 주문제작 문의를 등록하고, 같은 화면의 [견적 요청]으로 견적 요청 화면에 간다", async ({
  page,
}) => {
  await loginAsCustomer(page, "/support/custom-inquiry");
  await page.getByRole("link", { name: "글쓰기" }).click();
  await expect(box(page, "제목")).toBeVisible();
  await expect(page.getByRole("radiogroup")).toHaveCount(0);
  await box(page, "제목").fill(CUSTOM_INQUIRY.title);
  await box(page, "내용").fill(CUSTOM_INQUIRY.body);
  await submitInquiry(page);
  await expectToast(page, "문의를 등록했습니다.");

  await page.getByRole("link", { name: "목록으로" }).click();
  await expect(page).toHaveURL(/\/support\/custom-inquiry$/);
  await expect(page.getByRole("row").filter({ hasText: CUSTOM_INQUIRY.title })).toContainText(
    "답변 대기",
  );
  // 1:1 문의 목록에는 섞이지 않는다 (떠난 화면이 숨어 남아 있어 보이는 줄만 센다)
  await supportMenu(page).getByRole("link", { name: "1:1 문의" }).click();
  await expect(page.getByRole("row").filter({ hasText: AS_INQUIRY.title })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: CUSTOM_INQUIRY.title })).toHaveCount(0);

  await supportMenu(page).getByRole("link", { name: "주문제작 문의" }).click();
  await page.getByRole("main").getByRole("link", { name: "견적 요청" }).click();
  await expect(page).toHaveURL(/\/support\/estimate\/new$/);
  await expect(page.getByRole("heading", { name: "견적 요청", level: 1 })).toBeVisible();
});

test.describe("남의 문의", () => {
  test.use({ expectedConsoleErrors: [/status of 404/] });

  test("다른 고객의 문의 주소를 열면 없는 페이지로 보이고, 관리 API 는 거부된다", async ({
    page,
  }) => {
    await loginWith(
      page,
      CUSTOMERS.neighbor.userId,
      CUSTOMER_PASSWORD,
      "/login?redirect=%2Fsupport%2Finquiry",
    );
    await expect(page.getByText("등록한 문의가 없습니다.")).toBeVisible();

    await page.goto(`/support/inquiry/${asInquiryId}`);
    await expect(page.getByRole("heading", { name: "페이지를 찾을 수 없습니다." })).toBeVisible();
    await expect(page.getByText(AS_INQUIRY.title)).toHaveCount(0);
    // 쇼핑몰 틀 안의 404 라 머리글과 바닥글은 하나씩이다
    await expect(page.getByRole("banner")).toHaveCount(1);
    await expect(page.getByRole("contentinfo")).toHaveCount(1);

    for (const path of ["admin/inquiry", "admin/notice", "admin/dispute-record"]) {
      const response = await page.request.get(`/api/v1/${path}`, { headers: API });
      expect(response.status(), path).toBe(403);
    }
  });
});

test("담당자가 답변 대기인 A/S 문의에 답하면 대기 수가 줄고, 고객은 직원 이름 없이 답변을 본다", async ({
  page,
}) => {
  await loginWith(
    page,
    SECOND_STAFF.userId,
    SECOND_STAFF.password,
    "/login?redirect=%2Fadmin%2Finquiry",
  );
  await openAdminGroup(page, "고객센터");
  const menu = page
    .getByRole("navigation", { name: "관리 메뉴" })
    .getByRole("link", { name: /문의 관리/ });
  await expect(menu).toContainText("3");
  await expect(page.getByRole("link", { name: "분쟁 기록" })).toHaveCount(0);

  await pick(page, "문의 종류", "A/S");
  await pick(page, "답변 상태", "답변 대기");
  await expect(page.getByText("총 1건")).toBeVisible();
  await expect(page.getByText("오래된 등록순")).toBeVisible();

  await page.getByRole("button", { name: AS_INQUIRY.title }).click();
  const panel = page.getByRole("dialog", { name: AS_INQUIRY.title });
  await panel.getByRole("button", { name: "답변 등록" }).click();
  await expect(panel.getByText("답변을 입력해 주세요.")).toBeVisible();
  await panel.getByRole("textbox", { name: "답변" }).fill(AS_ANSWER);
  await panel.getByRole("button", { name: "답변 등록" }).click();
  await page
    .getByRole("dialog", { name: "답변을 등록할까요?" })
    .getByRole("button", { name: "답변 등록" })
    .click();
  await expectToast(page, "답변을 등록했습니다.");
  await expect(panel).toContainText(SECOND_STAFF.name);
  await expect(panel.getByRole("textbox")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(menu).toContainText("2");
  await expect(page.getByText("조건에 맞는 문의가 없습니다.")).toBeVisible();

  await loginAsCustomer(page, "/support/inquiry");
  await expect(page.getByRole("row").filter({ hasText: AS_INQUIRY.title })).toContainText(
    "답변 완료",
  );
  await page.getByRole("link", { name: AS_INQUIRY.title }).click();
  await expect(page.getByText("방문 일정을 잡겠습니다.")).toBeVisible();
  await expect(page.getByText("성원종합주방 고객센터")).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(SECOND_STAFF.name);
});

test.describe("동시 답변", () => {
  test.use({ expectedConsoleErrors: [/status of 409/] });

  test("답변을 쓰는 사이 다른 직원이 먼저 답하면, 먼저 저장된 답변만 남는다고 알린다", async ({
    page,
  }) => {
    await loginAsCustomer(page);
    const title = "그릇 묶음 구매 문의";
    const id = await createInquiryByApi(page, {
      kind: "GENERAL",
      title,
      body: "50개씩 묶어서 살 수 있나요?",
    });

    await login(page, "/login?redirect=%2Fadmin%2Finquiry");
    await page.getByRole("button", { name: title }).click();
    const panel = page.getByRole("dialog", { name: title });
    await panel.getByRole("textbox", { name: "답변" }).fill("나중에 쓴 답변");
    // 이 화면이 모르는 사이에 답변이 먼저 저장된다
    expect((await answerByApi(page, id, "네, 매장으로 연락해 주세요.")).ok()).toBe(true);

    await panel.getByRole("button", { name: "답변 등록" }).click();
    await page
      .getByRole("dialog", { name: "답변을 등록할까요?" })
      .getByRole("button", { name: "답변 등록" })
      .click();
    await expect(panel.getByText("다른 직원이 이미 답변했습니다.")).toBeVisible();
    await expect(panel.getByText("네, 매장으로 연락해 주세요.")).toBeVisible();
    await expect(panel.getByRole("textbox")).toHaveCount(0);
  });
});

test("고객이 탈퇴하면 문의는 사라지고, 분쟁이 될 세 건만 관리자의 분쟁 기록에 남는다", async ({
  page,
}) => {
  const { userId, name } = CUSTOMERS.leaving;
  // 첫 화면이 뜨는 중에 다른 주소로 가면 요청이 끊긴다. 로그인할 때 바로 갈 화면으로 간다
  await loginWith(page, userId, CUSTOMER_PASSWORD, "/login?redirect=%2Fsupport%2Finquiry");
  const ids: number[] = [];
  for (const inquiry of LEAVING_INQUIRIES) ids.push(await createInquiryByApi(page, inquiry));

  await login(page);
  for (const [index, { answer }] of LEAVING_INQUIRIES.entries()) {
    if (answer) expect((await answerByApi(page, ids[index], answer)).ok()).toBe(true);
  }

  await loginWith(page, userId, CUSTOMER_PASSWORD, "/login?redirect=%2Fmy");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  const withdraw = page.getByRole("dialog", { name: "회원 탈퇴" });
  await withdraw.getByLabel("비밀번호 확인").fill(CUSTOMER_PASSWORD);
  await withdraw.getByRole("button", { name: "탈퇴하기" }).click();
  await expect(page.getByText("탈퇴했습니다")).toBeVisible();

  // 담당자는 분쟁 기록을 읽지 못한다
  await loginWith(page, SECOND_STAFF.userId, SECOND_STAFF.password);
  const denied = await page.request.get("/api/v1/admin/dispute-record", { headers: API });
  expect(denied.status()).toBe(403);

  await login(page, "/login?redirect=%2Fadmin%2Finquiry");
  await expect(page.getByRole("button", { name: AS_INQUIRY.title })).toBeVisible();
  for (const { title } of LEAVING_INQUIRIES) await expect(page.getByText(title)).toHaveCount(0);

  await page.getByRole("link", { name: "분쟁 기록" }).click();
  await expect(page.getByText("총 3건")).toBeVisible();
  const [as, refund, custom, plain] = LEAVING_INQUIRIES;
  for (const { title } of [as, refund, custom]) {
    await expect(page.getByRole("button", { name: title })).toBeVisible();
  }
  await expect(page.getByText(plain.title)).toHaveCount(0);

  await page.getByRole("button", { name: custom.title }).click();
  const panel = page.getByRole("dialog", { name: custom.title });
  await expect(panel).toContainText(name);
  await expect(panel).toContainText(/01\d-\d{3,4}-\d{4}/);
  await expect(panel).toContainText(custom.body);
  await expect(panel).toContainText(custom.answer!);
});

test("비회원은 회사소개와 이용안내를 읽고, 로그인한 고객에게만 업무 버튼이 보인다", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "사이트 안내" });
  await footer.getByRole("link", { name: "회사소개" }).click();
  await expect(page.getByRole("heading", { name: "회사소개", level: 1 })).toBeVisible();
  for (const section of ["하는 일", "연혁", "매장 안내", "사업자 정보"]) {
    await expect(page.getByRole("heading", { name: section, level: 2 })).toBeVisible();
  }

  await footer.getByRole("link", { name: "이용안내" }).click();
  await expect(page.getByRole("heading", { name: "이용안내", level: 1 })).toBeVisible();
  const main = page.getByRole("main");
  const menu = page.getByRole("navigation", { name: "회사·이용안내" });
  await menu.getByRole("link", { name: "청약철회·반품·교환" }).click();
  await expect(page.getByRole("heading", { name: "청약철회·반품·교환" })).toBeFocused();
  await expect(main).toContainText("로그인 후 1:1 문의에서 A/S를 선택해 주세요.");
  await expect(main.getByRole("link", { name: "1:1 문의" })).toHaveCount(0);

  await loginAsCustomer(page, "/guide");
  await expect(main).not.toContainText("로그인 후");
  await main.getByRole("link", { name: "1:1 문의" }).click();
  await expect(page).toHaveURL(/\/support\/inquiry$/);
});

test("바닥글과 가입 화면에서 같은 이용약관을 읽고, 본문을 닫아도 체크가 남고 마케팅 없이 넘어간다", async ({
  page,
}) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "사이트 안내" });
  await footer.getByRole("link", { name: "이용약관" }).click();
  await expect(page.getByRole("heading", { name: "이용약관", level: 1 })).toBeVisible();
  const effective = page.getByText(/^시행일 \d{4}\.\d{2}\.\d{2}$/).first();
  const version = await effective.innerText();
  await footer.getByRole("link", { name: "개인정보 처리방침" }).click();
  await expect(page.getByRole("heading", { name: "개인정보 처리방침", level: 1 })).toBeVisible();

  await page.goto("/signup");
  const agree = (name: string) => page.getByRole("checkbox", { name });
  await agree("이용약관 동의 (필수)").check();
  const more = page.getByRole("button", { name: "이용약관 자세히" });
  await more.click();
  const policy = page.getByRole("dialog", { name: "이용약관" });
  await expect(policy).toContainText(version);
  await page.keyboard.press("Escape");
  await expect(policy).toBeHidden();
  await expect(more).toBeFocused();
  await expect(agree("이용약관 동의 (필수)")).toBeChecked();

  const next = page.getByRole("button", { name: "동의하고 본인확인하기" });
  await agree("개인정보 수집·이용 동의 (필수)").check();
  await expect(agree("마케팅 정보 수신 동의 (선택)")).not.toBeChecked();
  await expect(next).toBeEnabled();
});
