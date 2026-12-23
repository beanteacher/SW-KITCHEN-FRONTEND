import {
  type BrowserContext,
  type ConsoleMessage,
  expect,
  test as playwrightTest,
  type Page,
} from "@playwright/test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { BASE_URL, STORAGE_ORIGIN } from "./helpers/local";
import { WATCH_BROWSER_URL } from "./watchBrowser";

// 로컬 첫 관리자 계정. DB 에 다른 비밀번호로 만들어져 있으면 E2E_PASSWORD 로 넘긴다
export const USER_ID = process.env.E2E_USER_ID ?? "admin";
const PASSWORD = process.env.E2E_PASSWORD ?? "1234";

export async function login(page: Page, path = "/login") {
  await loginWith(page, USER_ID, PASSWORD, path);
}

// 아이디·비밀번호로 로그인한다 (관리자·직원). 처음 받은 비밀번호면 뜨는 안내 창은 닫고 넘어간다
export async function loginWith(page: Page, userId: string, password: string, path = "/login") {
  await leaveCustomer(page);
  await page.goto("about:blank");
  await page.goto(path);
  await page.getByLabel("아이디").fill(userId);
  await page.getByLabel("비밀번호", { exact: true }).fill(password);
  await page.getByRole("button", { name: "로그인" }).click();
  // 처음 받은 비밀번호면 안내 창이 뜬다. 닫으면 이동한다. 첫 화면을 만드느라 늦게 뜰 수 있어 이동과 창 중 먼저 오는 쪽을 기다린다
  const notice = page.getByRole("dialog", { name: "비밀번호 변경 권장" });
  await Promise.race([
    page.waitForURL((url) => url.pathname !== "/login"),
    notice.waitFor().then(() => notice.getByRole("button", { name: "확인" }).click()),
  ]);
  // 이동이 끝나야 쿠키가 저장된 것이다. 그 전에 다른 화면으로 가면 로그인 요청이 끊긴다
  await page.waitForURL((url) => url.pathname !== "/login");
}

// 카카오로 가입한 고객. 카카오 화면은 테스트가 대신 넘길 수 없어서, 사람이 한 번 로그인한 쿠키를 저장해 두고 쓴다
// (pnpm e2e:customer-login). 이 파일은 git 에 올리지 않는다
const CUSTOMER_STATE = resolve("e2e/.auth/customer.json");
const API_HEADERS = { "X-Requested-With": "XMLHttpRequest" };

// 이 앱(localhost)의 로그인 쿠키만 남긴다. 같은 창에 있는 카카오 쿠키는 남기지 않는다
export async function saveCustomerState(page: Page) {
  const cookies = (await page.context().cookies()).filter((cookie) =>
    ["access_token", "refresh_token"].includes(cookie.name),
  );
  if (!cookies.some((cookie) => cookie.name === "refresh_token")) return;
  // 고객 로그인일 때만 저장한다. 같은 창에 관리자 쿠키가 남아 있으면 그걸 고객 쿠키로 덮어쓰게 된다
  const access = cookies.find((cookie) => cookie.name === "access_token")?.value ?? "";
  const role = (() => {
    try {
      return JSON.parse(Buffer.from(access.split(".")[1] ?? "", "base64url").toString()).role;
    } catch {
      return undefined;
    }
  })();
  if (role !== "CUSTOMER") {
    throw new Error(
      `고객이 아닌 로그인(${role ?? "알 수 없음"})이라 고객 쿠키로 저장하지 않았습니다`,
    );
  }
  mkdirSync(dirname(CUSTOMER_STATE), { recursive: true });
  writeFileSync(CUSTOMER_STATE, JSON.stringify({ cookies }, null, 2));
}

// 고객으로 있는 동안 화면이 스스로 재발급하면 저장해 둔 쿠키는 곧 못 쓰게 된다 (재발급하면 앞 토큰은 잠시 뒤 막힘).
// 그래서 고객에서 벗어날 때(관리자 로그인·테스트 끝) 지금 쿠키를 다시 저장한다
let customerActive = false;

async function leaveCustomer(page: Page) {
  if (!customerActive) return;
  customerActive = false;
  await saveCustomerState(page);
}

// 저장해 둔 카카오 고객 쿠키로 들어간다. 재발급으로 새 쿠키를 받아 다시 저장해, 돌릴 때마다 14일이 이어진다
export async function loginAsCustomer(page: Page, to = "/") {
  if (!existsSync(CUSTOMER_STATE)) {
    throw new Error(
      "카카오 고객 로그인이 없습니다. pnpm e2e:customer-login 으로 한 번 로그인해 주세요",
    );
  }
  const { cookies } = JSON.parse(readFileSync(CUSTOMER_STATE, "utf8")) as {
    cookies: Parameters<BrowserContext["addCookies"]>[0];
  };
  // 열려 있던 화면(앞 테스트의 관리 화면 등)이 바뀐 쿠키로 요청하지 않게 먼저 빈 화면으로 나간다
  await page.goto("about:blank");
  const context = page.context();
  await context.clearCookies();
  await context.addCookies(cookies);
  const refreshed = await context.request.post("/api/v1/auth/refresh", { headers: API_HEADERS });
  if (!refreshed.ok()) {
    throw new Error(
      "카카오 고객 로그인이 끝났습니다 (14일). pnpm e2e:customer-login 으로 다시 로그인해 주세요",
    );
  }
  await saveCustomerState(page);
  customerActive = true;
  await page.goto(to);
}

// 로그인 안 한 상태에서 내 정보·재발급이 401 을 받는 건 정상 흐름이다. 브라우저가 이걸 콘솔 오류로 남긴다
const EXPECTED = [
  /Failed to load resource: the server responded with a status of 401/,
  // 개발 서버에서만 나는 React 서버 컴포넌트 성능 기록 버그. 서버가 미리 그려 둔(Prerender) 화면의 시각을 브라우저 시각으로 바꾸면
  // 음수가 되는데, React 가 시작만 0 으로 맞추고 끝 시각은 그대로 performance.measure 에 넘겨 오류가 난다
  // (next/dist/compiled/react-server-dom-turbopack/cjs/...client.browser.development.js). 배포 빌드에는 이 기록 코드가 없다
  /Failed to execute 'measure' on 'Performance': '\u200b.+ \[Prerender\]' cannot have a negative time stamp/,
];

// Safari 만 남기는 두 가지. 화면 동작과 상관없다
// - 위 React 성능 기록 버그를 Safari 는 "Type error" 로만 적는다. 같은 버그인지는 그 함수 이름으로 가린다
// - 화면을 떠나며(다음 테스트가 빈 화면으로 감) 끊긴 이 앱 주소 요청을 Safari 는 "access control checks" 로 적는다.
//   이 앱은 프론트와 같은 주소로만 요청하므로 진짜 접근 제어 오류가 아니다
const isSafariNoise = (error: Error) =>
  (error.message === "Type error" && !!error.stack?.includes("flushComponentPerformance")) ||
  isCanceledRequest(error.stack?.split("\n")[0] ?? "");
const isCanceledRequest = (line: string) =>
  line.startsWith(`Fetch API cannot load ${BASE_URL}/api/`) &&
  line.endsWith(" due to access control checks.");

// 로컬 이미지 저장소(LocalStack 무료판)는 다시 켜면 올린 파일이 사라진다. 로컬에서는 사진이 없어도 되므로
// 그 저장소의 파일을 못 불러온 오류는 세지 않는다 (다른 주소의 404 는 그대로 센다)
const isLocalStorageMiss = (message: ConsoleMessage) =>
  message.text().startsWith("Failed to load resource") &&
  message.location().url.startsWith(STORAGE_ORIGIN);

// 눈으로 보며 돌릴 때(E2E_WATCH=1)는 미리 띄운 Chrome 에 붙어 첫 탭 하나에서 이어 간다. 테스트가 실패해도 창은 닫지 않는다.
// 테스트 사이에는 쿠키와 바꿔 끼운 응답(page.route)을 지운다. 다른 사람으로 로그인해 보는 테스트(browser.newPage)만 창이 하나 더 뜬다
const watchTest = playwrightTest.extend<
  object,
  { sharedContext: BrowserContext; sharedPage: Page }
>({
  browser: [
    async ({ playwright }, provide) =>
      provide(await playwright.chromium.connectOverCDP(WATCH_BROWSER_URL)),
    { scope: "worker" },
  ],
  // 미리 띄운 창은 설정의 baseURL 을 모른다. "/login" 같은 짧은 주소를 여기서 앞에 붙여 준다
  // (Playwright 가 새로 만든 창은 baseURL 을 알지만, 작업자가 끝날 때 함께 닫혀서 쓸 수 없다)
  sharedContext: [
    async ({ browser }, provide, workerInfo) => {
      const context = browser.contexts()[0];
      const { baseURL, actionTimeout, navigationTimeout } = workerInfo.project.use;
      // 붙은 창에는 설정의 시간 제한이 들어가지 않는다. 여기서 넣어야 막힌 클릭이 무한정 기다리지 않는다
      if (actionTimeout) context.setDefaultTimeout(actionTimeout);
      if (navigationTimeout) context.setDefaultNavigationTimeout(navigationTimeout);
      const withBase = <T extends object>(target: T, names: string[]) => {
        const methods = target as Record<string, (url: string, ...rest: unknown[]) => unknown>;
        for (const name of names) {
          const original = methods[name].bind(target);
          methods[name] = (url, ...rest) => original(new URL(url, baseURL).href, ...rest);
        }
      };
      withBase(context.request, ["get", "post", "put", "patch", "delete", "head", "fetch"]);
      context.on("page", (page) => withBase(page, ["goto"]));
      context.pages().forEach((page) => withBase(page, ["goto"]));
      await provide(context);
    },
    { scope: "worker" },
  ],
  sharedPage: [
    async ({ sharedContext }, provide) =>
      provide(sharedContext.pages()[0] ?? (await sharedContext.newPage())),
    { scope: "worker" },
  ],
  // 이름이 use 이면 lint 가 React 훅으로 잘못 본다
  context: async ({ sharedContext }, provide) => provide(sharedContext),
  // 한 탭을 이어 쓰므로, 테스트가 page.route 로 바꿔 끼운 응답도 다음 테스트로 넘어가지 않게 뗀다
  page: async ({ sharedContext, sharedPage }, provide) => {
    await sharedContext.clearCookies();
    await provide(sharedPage);
    await sharedPage.unrouteAll({ behavior: "ignoreErrors" });
  },
});
const base = process.env.E2E_WATCH ? watchTest : playwrightTest;

// 모든 테스트에서 브라우저 콘솔 오류·화면 오류가 하나라도 나오면 실패시킨다 (Next 개발 오버레이 오류 포함)
// 일부러 서버 오류를 내는 테스트는 test.use({ expectedConsoleErrors: [...] }) 로 그 오류만 뺀다
export const test = base.extend<{ consoleErrors: string[]; expectedConsoleErrors: RegExp[] }>({
  expectedConsoleErrors: [[], { option: true }],
  consoleErrors: [
    async ({ page, expectedConsoleErrors }, use) => {
      const expected = [...EXPECTED, ...expectedConsoleErrors];
      const errors: string[] = [];
      const onConsole = (message: ConsoleMessage) => {
        if (message.type() !== "error") return;
        if (expected.some((pattern) => pattern.test(message.text()))) return;
        if (isLocalStorageMiss(message)) return;
        errors.push(`${new URL(page.url()).pathname}: ${message.text().split("\n")[0]}`);
      };
      const onPageError = (error: Error) => {
        if (expected.some((pattern) => pattern.test(error.message))) return;
        if (isSafariNoise(error)) return;
        errors.push(`${new URL(page.url()).pathname}: ${error.message}`);
      };
      page.on("console", onConsole);
      page.on("pageerror", onPageError);

      await use(errors);

      // 한 창을 이어 쓸 때 다음 테스트로 넘어가지 않게 뗀다
      page.off("console", onConsole);
      page.off("pageerror", onPageError);
      // 고객 쿠키를 저장하고 지운다. 남겨 두면 테스트가 끝난 뒤 열린 화면이 혼자 재발급해 저장한 쿠키를 못 쓰게 만든다
      await leaveCustomer(page);
      await page.context().clearCookies();
      expect(errors, "브라우저 콘솔 오류").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
