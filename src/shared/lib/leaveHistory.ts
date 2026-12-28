// 임시 기록은 원래 화면과 주소가 같다. Next 가 넣은 화면 정보도 그대로 복사한다.
interface Browser {
  history: Pick<History, "state" | "length" | "pushState" | "back">;
  location: Pick<Location, "href" | "pathname" | "replace">;
  addEventListener(
    type: "popstate",
    listener: (event: Event) => void,
    options: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: "popstate",
    listener: (event: Event) => void,
    options: EventListenerOptions,
  ): void;
}

export function createLeaveHistory(browser: Browser, ask: () => void) {
  const { history, location } = browser;
  let href = location.href;
  let active = false;
  let removing: Promise<void> | undefined;
  const marked = () => location.href === href && history.state?.leaveGuard === href;

  function arm() {
    if (!active || location.href !== href || removing) return;
    if (!marked()) history.pushState({ ...history.state, leaveGuard: href }, "", href);
    browser.addEventListener("popstate", onBack, { capture: true });
  }

  function onBack(event: Event) {
    if (location.href !== href || marked()) return;
    // 같은 화면을 Next 가 복원하기 전에 멈춘다. 창이 열린 채 다시 뒤로 가도 입력을 잃지 않는다.
    event.stopImmediatePropagation();
    arm();
    ask();
  }

  function stop() {
    active = false;
    browser.removeEventListener("popstate", onBack, { capture: true });
  }

  function clear() {
    stop();
    if (removing) return removing;
    if (!marked()) return Promise.resolve();
    // back 은 비동기다. 원래 기록으로 돌아온 뒤에만 저장 후 이동이나 주소 변경을 한다.
    removing = new Promise<void>((resolve) => {
      browser.addEventListener(
        "popstate",
        (event) => {
          if (location.href === href) event.stopImmediatePropagation();
          removing = undefined;
          arm();
          resolve();
        },
        { capture: true, once: true },
      );
      history.back();
    });
    return removing;
  }

  return {
    start() {
      // 제품 등록 뒤에는 같은 폼에서 수정 주소로 바뀐다.
      href = location.href;
      active = true;
      arm();
      return () => {
        stop();
        // 개발 모드에서 바로 다시 붙는 동안에는 같은 기록을 쓴다.
        queueMicrotask(() => {
          if (!active) void clear();
        });
      };
    },
    clear,
    async back() {
      // 임시 기록을 쌓으면 앞으로 갈 기록이 지워져 마지막 두 칸이 원래 화면과 임시 기록이다.
      const hasPrevious = history.length > 2;
      await clear();
      if (hasPrevious) history.back();
      else
        location.replace(
          location.pathname.startsWith("/admin/") ? "/admin/product" : "/product/new",
        );
    },
  };
}
