"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

// 서버가 그린 화면에 붙이는(hydration) 동안은 false, 다 붙인 뒤와 화면 안에서 옮긴 뒤에는 true
export function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
