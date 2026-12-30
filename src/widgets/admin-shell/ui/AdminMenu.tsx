"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Package,
  FileText,
  ShoppingBag,
  Headset,
  Users,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import type { AuthDto } from "@/features/auth";
import { cn, useHydrated } from "@/shared/lib";
import {
  folded,
  followGroup,
  groupLabel,
  shouldCloseOnBlur,
  menuGroups,
  overlay,
  readMenu,
  saveMenu,
  toggleGroup,
  togglePin,
} from "../lib/adminMenu";

const icons: Record<string, typeof Package> = {
  제품: Package,
  견적: FileText,
  주문: ShoppingBag,
  고객센터: Headset,
  회원: Users,
};

interface Props {
  activePath?: string;
  role?: AuthDto.Role;
  // 아무도 맡지 않은 견적 요청 수
  requestedCount?: number;
  // 결제 완료(배송 준비할) 주문 수
  paidCount?: number;
  // 처리하지 않은 반품·교환 신청 수
  claimCount?: number;
  // 답변을 기다리는 문의 수
  waitingInquiryCount?: number;
}

// 묶음 이름과 구분하도록 고른 메뉴는 파란 글자와 왼쪽 선으로 강조한다
export default function AdminMenu(props: Props) {
  const hydrated = useHydrated();
  return <Menu key={String(hydrated)} {...props} hydrated={hydrated} />;
}

function Menu({
  hydrated,
  activePath,
  role,
  requestedCount,
  paidCount,
  claimCount,
  waitingInquiryCount,
}: Props & { hydrated: boolean }) {
  const groups = menuGroups(activePath, role === "ADMIN", {
    requested: requestedCount,
    paid: paidCount,
    claims: claimCount,
    inquiries: waitingInquiryCount,
  });
  const current = groups.find((group) => group.current)?.title;
  const [state, setState] = useState(() => (hydrated ? readMenu(current) : folded));
  const [previousGroup, setPreviousGroup] = useState(current);
  if (previousGroup !== current) {
    setPreviousGroup(current);
    const next = followGroup(state, previousGroup, current);
    if (next !== state) setState(next);
  }

  const { pinned, overlay: shown } = state;
  useEffect(() => {
    if (hydrated && state.pinned) saveMenu(state);
  }, [hydrated, state]);

  const wide = pinned || shown;
  const box = useRef<HTMLElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const hovered = useRef(false);

  function show(on: boolean, delay = 0) {
    window.clearTimeout(timer.current);
    const change = () => setState((previous) => overlay(previous, on));
    if (delay) timer.current = window.setTimeout(change, delay);
    else change();
  }

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !box.current?.contains(event.target)) show(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || pinned) return;
      if (event.target instanceof Element && box.current?.contains(event.target)) {
        event.target.closest("[data-group]")?.querySelector("button")?.focus();
      }
      show(false);
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      window.clearTimeout(timer.current);
    };
  }, [pinned]);

  function commit(next: typeof state) {
    window.clearTimeout(timer.current);
    setState(next);
    if (pinned && !next.pinned) saveMenu(next);
  }

  const label = pinned ? "메뉴 접기" : "메뉴 고정";
  const Pin = pinned ? ChevronLeft : ChevronRight;
  const activeStyle = "bg-admin-menu-active text-edit shadow-[inset_3px_0_0_currentColor]";
  const focusStyle =
    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-edit";
  return (
    <aside
      ref={box}
      className={cn("relative z-[9] shrink-0", pinned ? "w-[200px]" : "w-14")}
      onPointerEnter={(e) => {
        if (e.pointerType === "touch") return;
        hovered.current = true;
        window.clearTimeout(timer.current);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "touch") return;
        hovered.current = false;
        show(false, 200);
      }}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) show(true);
      }}
      onBlur={(e) => {
        if (shouldCloseOnBlur(hovered.current, e.currentTarget.contains(e.relatedTarget)))
          show(false);
      }}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0",
          wide ? "w-[200px]" : "w-14",
          !pinned &&
            "motion-safe:transition-[width] motion-safe:duration-[160ms] ease-[cubic-bezier(.23,1,.32,1)]",
        )}
      >
        <nav
          aria-label="관리 메뉴"
          onPointerEnter={(e) => {
            if (e.pointerType !== "touch") show(true, 80);
          }}
          onPointerLeave={() => window.clearTimeout(timer.current)}
          className={cn(
            "relative z-[1] h-full overflow-x-hidden overflow-y-auto border-r border-admin-line bg-white py-4",
            shown && "shadow-[4px_0_12px_rgba(26,27,31,.12)]",
          )}
        >
          {groups.map(({ title, links, current, total }) => {
            const Icon = icons[title];
            const expanded = state.open.includes(title);
            const selected = current && !expanded;
            const id = "admin-menu-" + title;
            return (
              <div data-group="" key={title}>
                <button
                  type="button"
                  aria-label={groupLabel(title, expanded, total)}
                  aria-controls={id}
                  aria-expanded={expanded}
                  onClick={() => commit(toggleGroup(state, title))}
                  className={cn(
                    "relative flex h-[42px] cursor-pointer items-center gap-2.5 pr-3.5 pl-[18px] text-[15px] font-semibold whitespace-nowrap",
                    wide ? "w-[199px]" : "w-[55px]",
                    focusStyle,
                    selected ? activeStyle : "text-admin-menu-title hover:bg-admin-fill",
                  )}
                >
                  <Icon
                    size={20}
                    strokeWidth={1.5}
                    className={cn("shrink-0", !selected && "text-admin-menu-icon")}
                  />
                  {wide ? (
                    <>
                      {title}
                      {!expanded && total > 0 && (
                        <span className="-ml-2">
                          <CountBadge count={total} />
                        </span>
                      )}
                      <ChevronRight
                        size={14}
                        className={cn(
                          "ml-auto shrink-0 text-admin-menu-arrow motion-safe:transition-transform motion-safe:duration-[140ms] ease-[cubic-bezier(.23,1,.32,1)]",
                          expanded && "rotate-90",
                        )}
                      />
                    </>
                  ) : (
                    total > 0 && (
                      <span className="absolute top-[9px] left-[33px] size-2 rounded-full bg-admin-error ring-2 ring-white" />
                    )
                  )}
                </button>
                <ul id={id} hidden={!expanded} className="pb-2">
                  {links.map(({ href, label, active, count }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "block w-[199px] py-[9px] pr-3.5 pl-12 text-sm leading-[normal] whitespace-nowrap",
                          focusStyle,
                          active
                            ? [activeStyle, "font-bold"]
                            : "text-admin-menu-link hover:bg-admin-fill",
                        )}
                      >
                        {label}
                        {count > 0 && <CountBadge count={count} />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
        <button
          type="button"
          title={label}
          aria-label={label}
          onClick={() => commit(togglePin(state, current))}
          className="absolute top-[43px] -right-4 z-0 grid h-[30px] w-8 cursor-pointer place-items-center rounded-[8px] border border-admin-border bg-white pl-[15px] text-admin-menu-link after:absolute after:-inset-y-1 after:-right-1 after:left-0 hover:border-edit hover:text-edit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-edit"
        >
          <Pin size={14} />
        </button>
      </div>
    </aside>
  );
}

// 0 이면 붙이지 않는다
function CountBadge({ count }: { count: number }) {
  return (
    <span className="ml-1 inline-block h-[18px] min-w-[18px] rounded-[9px] bg-admin-error px-[5px] text-center align-[1px] text-[11px] leading-[18px] font-bold text-white">
      <span className="sr-only">대기 </span>
      {count > 99 ? "99+" : count}
      <span className="sr-only">건</span>
    </span>
  );
}
