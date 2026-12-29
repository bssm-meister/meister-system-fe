import { fetchAllPages, studentApi, submissionsApi } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";
import { useDataChanged } from "@/lib/data-events";
import { useKeyedLoad, type KeyedLoad } from "@/lib/hooks/use-keyed-load";

/** 한 학년도에 낸 증빙 전체. 최근에 낸 것부터 */
export function useSubmissions(studentId: number | null, year: number) {
  const list = useKeyedLoad(`${studentId}:${year}`, async () => {
    if (studentId === null) throw new Error("학생 번호가 없는 계정입니다.");
    const result = await fetchAllPages(
      async (page, size) =>
        (await studentApi.submissions(studentId, { year, page, size })).data,
      { key: (row) => row.submission_id },
    );
    return {
      ...result,
      items: result.items.sort(
        (a, b) =>
          b.created_at.localeCompare(a.created_at) || b.submission_id - a.submission_id,
      ),
    };
  });
  useDataChanged("submissions", list.reload);
  return list;
}

/**
 * 증빙 하나의 상세.
 * revision이 바뀌면 다시 불러온다. 목록이 새로 고쳐졌을 때 예전 상세가 남지 않게 한다.
 */
export function useSubmissionDetail(
  submissionId: number,
  revision: string | number = "",
): KeyedLoad<SubmissionDetailView> {
  return useKeyedLoad(`${submissionId}:${revision}`, () => submissionsApi.detail(submissionId));
}
