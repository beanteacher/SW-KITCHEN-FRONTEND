import { expect, it, vi } from "vitest";
import AdminRetryError from "./AdminRetryError";
it.each(["분류를 불러오지 못했습니다.", "담당자를 불러오지 못했습니다."])(
  "폼 제출 없이 다시 조회한다 (%s)",
  (message) => {
    const onRetry = vi.fn();
    const [text, , button] = AdminRetryError({ message, onRetry }).props.children;
    expect(text).toBe(message);
    expect(button.props.type).toBe("button");
    expect(button.props.children).toBe("다시 시도");
    button.props.onClick();
    expect(onRetry).toHaveBeenCalledOnce();
  },
);
