import { useSearchParams } from "next/navigation";

/**
 * 고른 탭을 주소의 tab 값으로 둔다. 다른 화면에서 특정 탭으로 바로 연결할 수 있고,
 * 메뉴로 다시 들어오면 첫 탭부터 보인다.
 */
export function useUrlTab(values: readonly string[]) {
  const param = useSearchParams().get("tab") ?? "";
  const index = Math.max(0, values.indexOf(param));

  function setIndex(next: number) {
    const url = new URL(window.location.href);
    if (next === 0) url.searchParams.delete("tab");
    else url.searchParams.set("tab", values[next]);
    window.history.replaceState(null, "", url);
  }

  return [index, setIndex] as const;
}
