"use client";

import { type MouseEvent, useRef } from "react";

// 창 상자 밖(어두운 곳)인지. 창의 빈 곳을 눌러도 target 은 dialog 라서 좌표로 가린다
function isOutside(event: MouseEvent<HTMLDialogElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return (
    event.target === event.currentTarget &&
    (event.clientX < box.left ||
      event.clientX >= box.right ||
      event.clientY < box.top ||
      event.clientY >= box.bottom)
  );
}

// <dialog> 에 펼쳐 넣는다. 누른 곳과 뗀 곳이 모두 바깥일 때만 닫는다
// 창 안에서 글을 끌어 고르다 밖에서 떼면 닫지 않는다
export function useOutsidePress(onClose: () => void) {
  const pressedOutside = useRef(false);
  return {
    onPointerDown: (event: MouseEvent<HTMLDialogElement>) => {
      pressedOutside.current = isOutside(event);
    },
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      const close = pressedOutside.current && isOutside(event);
      pressedOutside.current = false;
      if (close) onClose();
    },
  };
}
