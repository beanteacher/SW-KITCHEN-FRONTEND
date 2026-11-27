// 지금 주소에 맞는 메뉴 하나. /admin/estimate 와 /admin/estimate/request 처럼 한 메뉴 주소가 다른 메뉴 주소로
// 시작할 수 있어, 맞는 것 중 가장 긴 주소를 고른다
export function findActiveHref(pathname: string | undefined, hrefs: readonly string[]) {
  if (!pathname) return undefined;
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
