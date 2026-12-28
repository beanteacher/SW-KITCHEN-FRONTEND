import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./e2e/helpers/local";

// E2E_WATCH=1 이면 눈으로 보며 돌린다. 창 하나(e2e/watchBrowser.ts)를 띄워 두고 테스트가 거기에 붙는다
const WATCH = !!process.env.E2E_WATCH;

// 실제 백엔드에 붙어 돌린다. 백엔드(8080)와 DB 는 먼저 켜 둔다. 프론트는 켜져 있으면 그대로 쓰고, 없으면 띄운다
export default defineConfig({
  testDir: "./e2e",
  // 같은 계정으로 로그인·로그아웃하므로 한 번에 하나씩 돌린다
  workers: 1,
  ...(WATCH && { globalSetup: "./e2e/watchBrowser.ts" }),
  use: {
    baseURL: BASE_URL,
    // 평소에는 보이는 창에서 돈다. 뒤에서 돌릴 때만 E2E_HEADLESS=1 로 창을 띄우지 않는다
    headless: !!process.env.E2E_HEADLESS,
    trace: "retain-on-failure",
    // 클릭·입력·이동이 막히면 무한정 기다리지 않고 실패한다 (기본값은 제한 없음)
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  // Safari 는 http://localhost 에서 Secure 쿠키를 버려서 Chrome 과 결과가 달랐다. 둘 다 돌린다
  projects: [
    {
      name: "chromium",
      dependencies: ["reset"],
      use: {
        ...devices["Desktop Chrome"],
        ...(WATCH && { viewport: null, deviceScaleFactor: undefined }),
      },
    },
    { name: "webkit", dependencies: ["reset"], use: { ...devices["Desktop Safari"] } },
    // 시나리오 제품 사진 받기 (pnpm e2e:photos). 브라우저를 쓰지 않는다. 이미 받은 사진은 건너뛴다
    { name: "photos", testMatch: /photos\.setup\.ts/ },
    // 시작 전에 로컬 DB·S3 의 시나리오 데이터를 비운다 (백업 후). 사진 받기 뒤에 돈다
    { name: "reset", testMatch: /reset\.setup\.ts/, dependencies: ["photos"] },
    // 카카오 고객 로그인 저장. 사람이 로그인해야 해서 눈으로 보는 창에서만 돈다 (pnpm e2e:customer-login)
    {
      name: "customer-login",
      testMatch: /customer-login\.setup\.ts/,
      use: devices["Desktop Chrome"],
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: `${BASE_URL}/login`,
    reuseExistingServer: true,
  },
});
