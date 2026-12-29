"use client";

import { useState } from "react";
import { recordHoursLabel, recordId, recordSource } from "@/app/student/volunteer/volunteer-activity";
import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { VolunteerEditData } from "@/components/dialogs/volunteer-edit-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { Pagination } from "@/components/ui/pagination";
import { fetchAllPages, isTransientError, useAcademicYear, useAuth, volunteerApi } from "@/lib/api";
import type { VolunteerRecordView } from "@/lib/api/endpoints/volunteer";
import { formatKstDate } from "@/lib/certification";
import { notifyDataChanged, useDataChanged } from "@/lib/data-events";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { usePagedList } from "@/lib/hooks/use-paged-list";
import { GradeClassFilter, type useGradeClassFilter } from "../students/class-filter";
import type { StudentDirectory } from "../students/use-student-directory";

/** 승인된 봉사 실적. 최근에 활동한 것부터 */
async function loadApproved(year: number) {
  const { items, truncated } = await fetchAllPages(
    async (page, size) =>
      (await volunteerApi.listRecords({ year, status: "APPROVED", scope: "all", page, size })).data,
    { key: recordId },
  );
  return {
    items: items.sort((a, b) => b.activity_date.localeCompare(a.activity_date)),
    truncated,
  };
}

type ApprovedRecordsProps = {
  directory: StudentDirectory;
  classFilter: ReturnType<typeof useGradeClassFilter>;
  /** 정정하거나 삭제했을 때 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

/** 승인이 끝난 봉사 실적. 교사는 보기만 하고, 관리자는 정정하거나 삭제한다. */
export function ApprovedRecords({ directory, classFilter, onDone }: ApprovedRecordsProps) {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const { data, error, isLoading, reload } = useKeyedLoad(`volunteer-approved:${year}`, () =>
    loadApproved(year),
  );
  useDataChanged("volunteer", reload);
  const [query, setQuery] = useState("");

  const isAdmin = user?.role === "admin";
  const keyword = query.trim().toLowerCase();
  const all = data?.items ?? [];
  const matched = all.filter(
    (record) =>
      classFilter.matches(directory.byId?.get(record.student_id)) &&
      (!keyword ||
        `${directory.labelOf(record.student_id)} ${record.title} ${record.organization ?? ""} ${record.activity_date} ${formatKstDate(record.activity_date)}`
          .toLowerCase()
          .includes(keyword)),
  );
  const { rows, page, totalPages, setPage, range } = usePagedList(
    matched,
    `${year}|${classFilter.value}|${keyword}`,
  );

  function edit(record: VolunteerRecordView) {
    const editData: VolunteerEditData = {
      record,
      student: directory.labelOf(record.student_id),
      onDone,
    };
    open("volunteer-edit", { data: editData });
  }

  function remove(record: VolunteerRecordView) {
    const what = `${directory.labelOf(record.student_id)} 학생의 ‘${record.title}’`;
    const confirm: DeleteConfirmData = {
      title: "승인된 봉사 실적을 삭제할까요?",
      target: what,
      description: `${what} 봉사 실적이 지워지고, 인정된 시간이 누적 봉사시간에서 빠집니다. 삭제한 내역은 감사 로그에 남습니다.`,
    };
    open("delete-confirm", {
      data: confirm,
      onSubmit: async () => {
        try {
          await volunteerApi.deleteRecord(recordId(record), record.version);
        } catch (err) {
          // 다른 사람이 먼저 고쳤거나 지웠으면 뒤의 목록도 최신으로 바꾼다.
          if (!isTransientError(err)) notifyDataChanged("volunteer");
          throw err;
        }
        notifyDataChanged("volunteer");
        onDone(`${what} 봉사 실적을 삭제했습니다.`);
      },
    });
  }

  return (
    <section aria-label="승인된 봉사 실적" className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <GradeClassFilter filter={classFilter} />
        <div className="relative max-lg:w-full lg:w-72">
          <Icon
            name="search"
            className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
          />
          <input
            type="search"
            placeholder="학생·활동명·기관·날짜 검색"
            aria-label="학생·활동명·기관·날짜 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full min-h-10 pl-9 pr-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant"
          />
        </div>
        {data ? (
          <span
            aria-live="polite"
            className="font-label text-label-md text-on-surface-variant tabular-nums"
          >
            {matched.length}건{range ? ` · ${range}` : ""}
          </span>
        ) : null}
      </div>
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {data?.truncated ? (
        <p role="note" className="font-body text-body-sm text-on-surface-variant">
          자료가 너무 많아 일부만 불러왔습니다. 보이지 않는 실적이 있을 수 있습니다.
        </p>
      ) : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-md text-on-surface-variant">
          승인된 실적을 불러오는 중...
        </p>
      ) : data && matched.length === 0 ? (
        <EmptyCard>
          {all.length > 0 ? "조건에 맞는 실적이 없습니다." : "이 학년도에 승인된 봉사 실적이 없습니다."}
        </EmptyCard>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {rows.map((record) => {
            const source = record.source === "STUDENT" ? "학생이 신청" : recordSource(record);
            return (
              <li
                key={recordId(record)}
                className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex max-sm:flex-col sm:items-center justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="flex flex-wrap items-center gap-gutter-xs font-title text-title-md text-on-surface">
                    {record.title}
                    {source ? (
                      <Badge tone="info" size="sm">
                        {source}
                      </Badge>
                    ) : null}
                    {record.is_disciplinary ? (
                      <Badge tone="warning" size="sm">
                        징계 봉사
                      </Badge>
                    ) : null}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                    {[
                      directory.labelOf(record.student_id),
                      formatKstDate(record.activity_date),
                      record.organization,
                      `인정 ${recordHoursLabel(record)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {record.review_comment ? (
                    <span className="font-body text-body-sm text-on-surface-variant break-words">
                      심사 의견: {record.review_comment}
                    </span>
                  ) : null}
                </div>
                {isAdmin ? (
                  <div className="flex items-center gap-gutter-xs shrink-0 max-sm:self-end">
                    <Button
                      variant="secondary"
                      size="compact"
                      label="md"
                      aria-label={`정정, ${record.title}`}
                      onClick={() => edit(record)}
                    >
                      정정
                    </Button>
                    <Button
                      variant="dangerText"
                      size="compact"
                      label="md"
                      aria-label={`삭제, ${record.title}`}
                      onClick={() => remove(record)}
                    >
                      삭제
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </section>
  );
}
