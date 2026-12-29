import { fetchAllPages, submissionsApi } from "@/lib/api";
import type {
  SubmissionDetailView,
  SubmissionListRow,
} from "@/lib/api/endpoints/submissions";

export type SubmissionItem = SubmissionListRow;

/**
 * 심사 대기는 교사가 아직 판정하지 않은 증빙(1 제출완료, 2 검토중)이고 이의신청(6)은 따로 센다.
 * 보완요청(5)은 학생이 다시 낼 차례라 대기로 세지 않는다. 대시보드와 심사 화면이 이 기준을 함께 쓴다.
 */
const PENDING_CODES = [1, 2];
const APPEAL_CODES = [6];
const DONE_CODES = [3, 4, 5, 7, 8];

export const isPending = (code: number) => PENDING_CODES.includes(code);
export const isAppeal = (code: number) => APPEAL_CODES.includes(code);

const byCreatedAt = (a: SubmissionItem, b: SubmissionItem) =>
  a.created_at.localeCompare(b.created_at) || a.submission_id - b.submission_id;

export function loadSubmissions(query: {
  year: number;
  status_code?: number;
  approval_stage?: string;
}) {
  return fetchAllPages(
    async (page, size) => {
      const res = await submissionsApi.list({ ...query, page, size });
      return {
        items: res.data ?? [],
        total: res.metadata?.total_elements as number | undefined,
      };
    },
    { key: (row) => row.submission_id },
  );
}

async function loadByCodes(year: number, codes: number[]) {
  const results = await Promise.all(
    codes.map((status_code) => loadSubmissions({ year, status_code })),
  );
  return {
    items: results
      .flatMap((result, index) => result.items.filter((row) => row.status_code === codes[index]))
      .sort(byCreatedAt),
    truncated: results.some((result) => result.truncated),
  };
}

/** 교사가 처리해야 할 증빙 전체. 오래 기다린 것부터 */
export async function loadReviewQueue(year: number) {
  const [pending, appeals] = await Promise.all([
    loadByCodes(year, PENDING_CODES),
    loadByCodes(year, APPEAL_CODES),
  ]);
  return {
    pending: pending.items,
    appeals: appeals.items,
    truncated: pending.truncated || appeals.truncated,
  };
}

/** 판정이 끝난 증빙. 최근에 낸 것부터 */
export async function loadReviewed(year: number) {
  const { items, truncated } = await loadByCodes(year, DONE_CODES);
  return { items: items.reverse(), truncated };
}

export function submissionTitle(row: { detail: string | null; item_name: string | null }) {
  return row.detail || row.item_name || "제목 없는 증빙";
}

/** 가장 최근에 이의신청으로 바뀐 기록 */
export function latestAppeal(detail: SubmissionDetailView) {
  return detail.logs
    .filter((log) => log.new_status_code === 6)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
}
