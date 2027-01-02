import type { Page } from "@playwright/test";
import { nextStaff, type StaffSeed } from "./data/staff";
import { expect, login, loginAsCustomer, loginWith, test, USER_ID } from "./fixtures";
import { openAdminGroup } from "./helpers/adminMenu";
import { expectToast, pick } from "./helpers/productAdmin";

// 계정 흐름: 로그인·로그아웃·토큰 재발급, 관리자가 새 직원을 들여 연락처·역할·비밀번호를 관리하고 정지·해제한다.
// 새 직원은 관리자가 알려 준 비밀번호로 들어와 내 비밀번호로 직접 바꾼다. 카카오 고객은 내 정보·마케팅 수신·탈퇴 안내를 본다.
// 직원은 지우지 않으므로 실행마다 다른 사람을 들인다. 카카오 고객은 탈퇴·로그아웃하지 않는다 (저장한 로그인이 끊긴다)
test.describe.configure({ mode: "serial" });

const API_HEADERS = { "X-Requested-With": "XMLHttpRequest" };
let staff: StaffSeed;

const banner = (page: Page) => page.getByRole("banner");
// 처음 연 화면은 서버가 보낸 사본이 잠깐 숨은 상자에 같이 있어 보이는 칸만 집는다
const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).locator("visible=true");
const staffRow = (page: Page, userId: string) =>
  page.getByRole("row").filter({ has: page.getByRole("cell", { name: userId, exact: true }) });

test("로그인 전 쇼핑몰 머리글은 [로그인 / 회원가입]이고, 틀린 비밀번호는 안내 후 칸을 비운다", async ({
  page,
}) => {
  await page.goto("/product/new");
  await expect(banner(page).getByRole("link", { name: /로그인/ })).toBeVisible();

  await banner(page)
    .getByRole("link", { name: /로그인/ })
    .click();
  await expect(page).toHaveURL(/\/login/);
  await field(page, "아이디").fill(USER_ID);
  await field(page, "비밀번호").fill("sungwon-wrong!");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("아이디 또는 비밀번호가 맞지 않습니다.")).toBeVisible();
  await expect(field(page, "비밀번호")).toHaveValue("");
});

test("관리자가 로그인하면 가려던 화면으로 가고, 새로고침해도 로그인이 남고, 쇼핑몰 머리글은 [로그아웃]이다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fcategory");
  await expect(page).toHaveURL(/\/admin\/category$/);

  await page.reload();
  await expect(page.getByText(`${USER_ID} · 관리자`)).toBeVisible();

  await page.goto("/product/new");
  await expect(banner(page).getByRole("button", { name: "로그아웃" })).toBeVisible();
});

test("접속 토큰이 만료돼도(30분) 로그인 유지 토큰으로 이어서 쓴다", async ({ page, context }) => {
  await login(page);
  // 첫 화면 요청이 끝난 뒤에 지운다. 도중에 지우면 두 요청이 함께 재발급을 요청해 하나가 진다
  await expect(page.getByText(/검색 결과|등록한 제품이 없습니다/)).toBeVisible();
  await context.clearCookies({ name: "access_token" });

  // 제목은 데이터 없이 먼저 그려진다. 분류 표가 보이면 재발급을 거쳐 데이터를 받은 것이다
  await openAdminGroup(page, "제품");
  await page.getByRole("link", { name: "분류 관리" }).click();
  await expect(page.getByRole("region", { name: "대분류" }).getByRole("row").nth(1)).toBeVisible();
  await expect
    .poll(async () => (await context.cookies()).map((cookie) => cookie.name))
    .toContain("access_token");
});

test("관리자가 새 직원 계정을 만들면 담당자로 사용 중이 되고, 자기 계정은 정지·비밀번호 변경을 할 수 없다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fstaff");
  const list = await page.request.get("/api/v1/admin/staff", { headers: API_HEADERS });
  const { data } = (await list.json()) as { data: { userId: string }[] };
  staff = nextStaff(data.map((item) => item.userId));

  await page.getByRole("button", { name: "+ 직원 추가" }).click();
  const add = page.getByRole("dialog", { name: "직원 추가" });
  await add.getByRole("textbox", { name: "아이디", exact: true }).fill(staff.userId);
  await add.getByRole("textbox", { name: "이름", exact: true }).fill(staff.name);
  await add.getByRole("textbox", { name: "연락처", exact: true }).fill(staff.phone);
  await add.getByLabel("비밀번호", { exact: true }).fill(staff.firstPassword);
  await add.getByLabel("비밀번호 확인").fill(staff.firstPassword);
  await add.getByRole("button", { name: "추가" }).click();
  await expectToast(page, "직원 계정을 만들었습니다.");

  const row = staffRow(page, staff.userId);
  await expect(row).toContainText(staff.name);
  await expect(row).toContainText(
    `${staff.phone.slice(0, 3)}-${staff.phone.slice(3, 7)}-${staff.phone.slice(7)}`,
  );
  await expect(row.getByRole("combobox", { name: `${staff.userId} 역할` })).toHaveText("담당자");
  await expect(row).toContainText("사용 중");

  // 내 줄: (나) 표시, 역할은 글자로만, [정지]·[비밀번호 변경] 없음
  const mine = staffRow(page, USER_ID);
  await expect(mine).toContainText("(나)");
  await expect(mine.getByRole("combobox")).toHaveCount(0);
  await expect(mine.getByRole("button", { name: "정지", exact: true })).toHaveCount(0);
  await expect(mine.getByRole("button", { name: "비밀번호 변경" })).toHaveCount(0);
});

test("새 직원이 받은 비밀번호로 들어와 내 비밀번호로 바꾸면, 다음부터는 새 비밀번호로만 들어온다", async ({
  page,
}) => {
  await page.goto("/login");
  await field(page, "아이디").fill(staff.userId);
  await field(page, "비밀번호").fill(staff.firstPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText(`${staff.userId} · 담당자`)).toBeVisible();

  // 담당자에게는 직원 계정 메뉴가 없다
  await openAdminGroup(page, "회원");
  await expect(page.getByRole("link", { name: "직원 계정" })).toHaveCount(0);
  await openAdminGroup(page, "견적");
  await expect(page.locator('nav a[href^="/admin/estimate"]')).toHaveCount(2);
  await expect(page.getByRole("link", { name: "견적", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "비밀번호 변경" }).click();
  await field(page, "현재 비밀번호").fill(staff.firstPassword);
  await field(page, "새 비밀번호").fill(staff.ownPassword);
  await field(page, "새 비밀번호 확인").fill(staff.ownPassword);
  await page.getByRole("button", { name: "비밀번호 변경" }).last().click();
  await expectToast(page, "비밀번호를 바꿨습니다.");

  // 예전 비밀번호로는 들어올 수 없고, 새 비밀번호로 들어온다
  await page.context().clearCookies();
  await page.goto("/login");
  await field(page, "아이디").fill(staff.userId);
  await field(page, "비밀번호").fill(staff.firstPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("아이디 또는 비밀번호가 맞지 않습니다.")).toBeVisible();
  await page.goto("/login");
  await field(page, "아이디").fill(staff.userId);
  await field(page, "비밀번호").fill(staff.ownPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/admin\/product$/);
});

test("관리자가 직원 연락처를 바꾸고, 잠시 관리자로 올렸다가 다시 담당자로 돌린다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fstaff");
  const row = staffRow(page, staff.userId);

  // 회사 휴대폰을 새로 받았다
  const newPhone = `010${staff.phone.slice(7)}${staff.phone.slice(3, 7)}`;
  await row.getByRole("button", { name: "연락처 변경" }).click();
  const phoneDialog = page.getByRole("dialog", { name: "연락처 변경" });
  await phoneDialog.getByRole("textbox", { name: "휴대폰 번호" }).fill(newPhone);
  await phoneDialog.getByRole("button", { name: "변경", exact: true }).click();
  await expectToast(page, "연락처를 변경했습니다.");
  await expect(row).toContainText(
    `${newPhone.slice(0, 3)}-${newPhone.slice(3, 7)}-${newPhone.slice(7)}`,
  );

  await pick(row, `${staff.userId} 역할`, "관리자");
  await expectToast(page, "역할을 관리자(으)로 바꿨습니다.");
  await pick(row, `${staff.userId} 역할`, "담당자");
  await expectToast(page, "역할을 담당자(으)로 바꿨습니다.");
  await expect(row.getByRole("combobox", { name: `${staff.userId} 역할` })).toHaveText("담당자");
});

test("직원이 비밀번호를 잊으면 관리자가 새로 정해 주고, 직원은 그 비밀번호로 들어온다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fstaff");
  await staffRow(page, staff.userId).getByRole("button", { name: "비밀번호 변경" }).click();
  const dialog = page.getByRole("dialog", { name: "비밀번호 변경" });
  await dialog.getByLabel("새 비밀번호", { exact: true }).fill(staff.firstPassword);
  await dialog.getByLabel("새 비밀번호 확인").fill(staff.firstPassword);
  await dialog.getByRole("button", { name: "변경", exact: true }).click();
  await expectToast(page, "비밀번호를 바꿨습니다.");

  await page.context().clearCookies();
  await page.goto("/login");
  await field(page, "아이디").fill(staff.userId);
  await field(page, "비밀번호").fill(staff.firstPassword);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText(`${staff.userId} · 담당자`)).toBeVisible();
});

test.describe("직원 정지", () => {
  // 정지된 계정의 로그인은 서버가 403 으로 거절한다. 브라우저가 이것을 콘솔에 남긴다
  test.use({ expectedConsoleErrors: [/status of 403/] });

  test("관리자가 퇴사한 직원을 정지하면 로그인할 수 없고, 정지를 풀면 다시 들어온다", async ({
    page,
  }) => {
    await login(page, "/login?redirect=%2Fadmin%2Fstaff");
    const row = staffRow(page, staff.userId);
    await row.getByRole("button", { name: "정지", exact: true }).click();
    const ask = page.getByRole("dialog", { name: "정지할까요?" });
    await expect(ask).toContainText(staff.userId);
    await ask.getByRole("button", { name: "정지" }).click();
    await expectToast(page, `${staff.userId} 계정을 정지했습니다.`);
    await expect(row).toContainText("정지");
    await expect(row.getByRole("button", { name: "정지 해제" })).toBeVisible();

    await page.context().clearCookies();
    await page.goto("/login");
    await field(page, "아이디").fill(staff.userId);
    await field(page, "비밀번호").fill(staff.firstPassword);
    await page.getByRole("button", { name: "로그인" }).click();
    await expect(
      page.getByText("사용이 정지된 계정입니다. 관리자에게 문의해 주세요."),
    ).toBeVisible();

    // 재입사: 정지를 푼다
    await login(page, "/login?redirect=%2Fadmin%2Fstaff");
    await staffRow(page, staff.userId).getByRole("button", { name: "정지 해제" }).click();
    await expectToast(page, `${staff.userId} 계정의 정지를 풀었습니다.`);
    await loginWith(page, staff.userId, staff.firstPassword);
    await expect(page.getByText(`${staff.userId} · 담당자`)).toBeVisible();
  });
});

test("관리자가 회원 목록에서 카카오로 가입한 고객을 찾고, 없는 회원은 안내를 본다", async ({
  page,
}) => {
  await login(page, "/login?redirect=%2Fadmin%2Fmember");
  await expect(page.getByRole("heading", { name: "회원 목록" })).toBeVisible();
  const me = await (
    await page.request.get("/api/v1/admin/member", { headers: API_HEADERS })
  ).json();
  const customer = (me as { data: { content: { name: string }[] } }).data.content[0];

  const keyword = page.getByRole("textbox", { name: "검색어" });
  await keyword.fill(customer.name);
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page).toHaveURL(/keyword=/);
  const row = page.getByRole("row").filter({ hasText: customer.name }).first();
  await expect(row).toContainText("카카오");

  await keyword.fill("홍길동없는회원");
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page.getByText("찾는 회원이 없습니다.")).toBeVisible();
});

test("카카오 고객이 내 정보에서 가입 방법·연결된 계정을 보고, 마케팅 수신을 바꿨다가 되돌린다", async ({
  page,
}) => {
  await loginAsCustomer(page, "/my");
  await expect(page.getByRole("heading", { name: "마이페이지" })).toBeVisible();
  await expect(page.getByText("카카오로 가입")).toBeVisible();

  const marketing = page.getByRole("switch", { name: "마케팅 정보 수신" });
  const before = await marketing.getAttribute("aria-checked");
  await marketing.click();
  const changed = before === "true" ? "동의 철회" : "동의";
  await expect(
    page.getByRole("status").filter({ hasText: `마케팅 정보 수신 ${changed}가` }),
  ).toContainText(/\d{4}\.\d{2}\.\d{2}에 처리되었습니다/);

  // 원래대로 돌려 둔다
  await marketing.click();
  await expect(marketing).toHaveAttribute("aria-checked", before ?? "false");
});

test("카카오 고객이 탈퇴 창을 열면 비밀번호 대신 카카오로 한 번 더 확인하라고 안내한다 (탈퇴하지 않고 닫는다)", async ({
  page,
}) => {
  await loginAsCustomer(page, "/my");
  await page.getByRole("button", { name: "회원 탈퇴" }).click();
  const dialog = page.getByRole("dialog", { name: "회원 탈퇴" });
  await expect(dialog).toContainText("되돌릴 수 없습니다.");
  await expect(dialog).toContainText("본인 확인을 위해 카카오 로그인을 한 번 더 합니다.");
  await expect(dialog.getByLabel("비밀번호 확인")).toHaveCount(0);
  await dialog.getByRole("button", { name: "취소" }).click();
  await expect(dialog).toBeHidden();
});

test("가입·비밀번호 찾기 화면은 다른 화면에 다녀오면 넣던 내용이 비어 있다", async ({ page }) => {
  await page.goto("/signup");
  await page.getByText("약관 전체 동의하기").click();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.getByRole("link", { name: "이전" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("link", { name: "아이디로 가입하기" }).click();
  await expect(page.getByRole("checkbox").first()).not.toBeChecked();

  await page.goto("/find/password");
  await field(page, "비밀번호를 찾으려는 아이디").fill(staff.userId);
  await page.getByRole("link", { name: "아이디 찾기" }).first().click();
  await expect(page).toHaveURL(/\/find\/id$/);
  await page.getByRole("link", { name: "비밀번호 재설정" }).click();
  await expect(field(page, "비밀번호를 찾으려는 아이디")).toHaveValue("");
});

test.describe("직원 교대", () => {
  test.use({ expectedConsoleErrors: [/status of 403/] });

  test("새 직원을 한 명 더 들이고, 먼저 들인 직원은 퇴사로 정지해 둔다", async ({ page }) => {
    await login(page, "/login?redirect=%2Fadmin%2Fstaff");
    const list = await page.request.get("/api/v1/admin/staff", { headers: API_HEADERS });
    const { data } = (await list.json()) as { data: { userId: string }[] };
    const next = nextStaff(data.map((item) => item.userId));

    await page.getByRole("button", { name: "+ 직원 추가" }).click();
    const add = page.getByRole("dialog", { name: "직원 추가" });
    await add.getByRole("textbox", { name: "아이디", exact: true }).fill(next.userId);
    await add.getByRole("textbox", { name: "이름", exact: true }).fill(next.name);
    await add.getByRole("textbox", { name: "연락처", exact: true }).fill(next.phone);
    await add.getByLabel("비밀번호", { exact: true }).fill(next.firstPassword);
    await add.getByLabel("비밀번호 확인").fill(next.firstPassword);
    await add.getByRole("button", { name: "추가" }).click();
    await expectToast(page, "직원 계정을 만들었습니다.");
    await expect(staffRow(page, next.userId)).toContainText("사용 중");

    const leaving = staffRow(page, staff.userId);
    await leaving.getByRole("button", { name: "정지", exact: true }).click();
    await page
      .getByRole("dialog", { name: "정지할까요?" })
      .getByRole("button", { name: "정지" })
      .click();
    await expectToast(page, `${staff.userId} 계정을 정지했습니다.`);
    await expect(leaving).toContainText("정지");

    // 새 직원은 들어오고, 나간 직원은 들어오지 못한다
    await loginWith(page, next.userId, next.firstPassword);
    await expect(page.getByText(`${next.userId} · 담당자`)).toBeVisible();
    await page.context().clearCookies();
    await page.goto("/login");
    await field(page, "아이디").fill(staff.userId);
    await field(page, "비밀번호").fill(staff.firstPassword);
    await page.getByRole("button", { name: "로그인" }).click();
    await expect(
      page.getByText("사용이 정지된 계정입니다. 관리자에게 문의해 주세요."),
    ).toBeVisible();
  });
});

test("관리자가 로그아웃하면 쿠키가 지워지고, 관리 화면은 로그인 화면으로 보낸다", async ({
  page,
  context,
}) => {
  await login(page);
  await page.goto("/product/new");
  // 로그아웃하면 페이지를 통째로 새로 불러온다. 그 응답이 오기 전에 다른 화면으로 가면 요청이 끊긴다
  const reloaded = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === "/product/new" &&
      response.request().resourceType() === "document",
  );
  await banner(page).getByRole("button", { name: "로그아웃" }).click();
  await reloaded;
  await page.waitForLoadState("networkidle");

  await expect(banner(page).getByRole("link", { name: /로그인/ })).toBeVisible();
  expect((await context.cookies()).filter((cookie) => cookie.domain === "localhost")).toHaveLength(
    0,
  );
  await page.goto("/admin/product");
  await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin%2Fproduct$/);
});
