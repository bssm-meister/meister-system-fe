import type { ConnectedDraftRow } from "../../../lib/api/endpoints/promotions.ts";
import { onSessionEnd } from "../../../lib/session-cleanup.ts";

/**
 * 저장하지 않은 반편성 입력. 학생 정보라 브라우저 저장소에는 남기지 않고 이 탭의 메모리에만 두며,
 * 다른 메뉴에 다녀와도 남고 로그아웃하면 지운다.
 */
const drafts = new Map<number, ConnectedDraftRow[]>();

const warnBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

function syncUnloadWarning() {
  if (typeof window === "undefined") return;
  if (drafts.size > 0) window.addEventListener("beforeunload", warnBeforeUnload);
  else window.removeEventListener("beforeunload", warnBeforeUnload);
}

export function readPromotionDraft(targetYear: number): ConnectedDraftRow[] {
  return drafts.get(targetYear) ?? [];
}

/** 입력한 행만 넘긴다. 하나도 없으면 지운다. */
export function savePromotionDraft(targetYear: number, rows: ConnectedDraftRow[]) {
  if (rows.length > 0) drafts.set(targetYear, rows);
  else drafts.delete(targetYear);
  syncUnloadWarning();
}

onSessionEnd(() => {
  drafts.clear();
  syncUnloadWarning();
});
