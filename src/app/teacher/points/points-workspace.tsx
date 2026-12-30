"use client";

import Link from "next/link";
import { useState } from "react";
import { formatKstDate } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import type { DeleteConfirmData } from "@/components/dialogs/delete-confirm-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { PointsEditData } from "@/components/dialogs/points-edit-dialog";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard } from "@/components/ui/list-card";
import { Pagination } from "@/components/ui/pagination";
import { EmptyRow } from "@/components/ui/table-rows";
import { fetchAllPages, pointsApi, useAcademicYear, useAuth } from "@/lib/api";
import type { PointType, PointView } from "@/lib/api/endpoints/points";
import { cn } from "@/lib/cn";
import { notifyDataChanged, useDataChanged } from "@/lib/data-events";
import { usePagedList } from "@/lib/hooks/use-paged-list";
import { formatPoints, pointLabel, pointTextClass, pointTone } from "@/lib/points";
import { GradeClassFilter, useGradeClassFilter } from "../students/class-filter";
import { useStudentDirectory } from "../students/use-student-directory";
import { GrantForm } from "./grant-form";

/** 휴대폰에서는 내역 하나가 카드 한 장이라 한 화면에 너무 많이 두지 않는다. */
const PAGE_SIZE = 20;

const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant whitespace-nowrap");

/** 한 학년도의 상벌점. 최근에 있었던 일부터 */
async function loadPoints(year: number) {
  const { items, truncated } = await fetchAllPages(
    async (page, size) => {
      const res = await pointsApi.list({ year, page, size });
      return { items: res.data?.items ?? [], total: res.data?.total };
    },
    { key: (record) => record.point_id },
  );
  return {
    items: items.sort(
      (a, b) => b.occurred_at.localeCompare(a.occurred_at) || b.point_id - a.point_id,
    ),
    truncated,
  };
}

/** 교사와 관리자가 함께 쓰는 상벌점 화면 */
export function PointsWorkspace() {
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const { open } = useDialog();
  const directory = useStudentDirectory();
  const records = useKeyedLoad(`points:${year}`, () => loadPoints(year));
  useDataChanged("points", () => {
    records.reload();
    directory.reload();
  });

  const [mineOnly, setMineOnly] = useState(false);
  const [kindFilter, setKindFilter] = useState<"" | PointType>("");
  const [query, setQuery] = useState("");
  const classFilter = useGradeClassFilter(directory.students);

  const isAdmin = user?.role === "admin";
  /** 담임이 아닌 교사는 서버가 본인이 부여한 내역만 주므로 거를 것이 없다. */
  const isHomeroom = user?.role === "teacher" && Boolean(user.grade && user.class_no);
  const isMine = (record: PointView) =>
    Boolean(user?.name) && record.assigned_by_name === user?.name;
  const canEdit = (record: PointView) => isAdmin || isMine(record);

  const keyword = query.trim().toLowerCase();
  const all = records.data?.items ?? [];
  const matchesGradeClass = (studentId: number) => {
    if (classFilter.grades.length === 0 && classFilter.classNos.length === 0) return true;
    const student = directory.byId?.get(studentId);
    if (!student) return false;
    if (classFilter.grades.length > 0 && !classFilter.grades.includes(student.grade)) return false;
    if (classFilter.classNos.length > 0 && !classFilter.classNos.includes(student.class_no)) {
      return false;
    }
    return true;
  };
  const visible = all.filter(
    (record) =>
      (!mineOnly || isMine(record)) &&
      (!kindFilter || record.type === kindFilter) &&
      matchesGradeClass(record.student_id) &&
      (!keyword ||
        `${directory.labelOf(record.student_id)} ${record.rule_name ?? ""} ${record.reason ?? ""}`
          .toLowerCase()
          .includes(keyword)),
  );
  const { rows, page, totalPages, setPage, range } = usePagedList(
    visible,
    [
      year,
      mineOnly,
      kindFilter,
      classFilter.grades.join(","),
      classFilter.classNos.join(","),
      keyword,
    ].join("|"),
    PAGE_SIZE,
  );
  const emptyText = records.isLoading
    ? "상벌점 내역을 불러오는 중..."
    : !records.data
      ? "내역을 다시 불러오면 여기에 나타납니다."
      : all.length > 0
        ? "조건에 맞는 내역이 없습니다."
        : "이 학년도에 부여한 상벌점이 없습니다.";

  function edit(record: PointView) {
    const data: PointsEditData = { record, student: directory.labelOf(record.student_id) };
    open("points-edit", { data });
  }

  function remove(record: PointView) {
    const data: DeleteConfirmData = {
      target: `${directory.labelOf(record.student_id)} · ${record.rule_name ?? record.reason} ${formatPoints(record.type, record.points)}점`,
    };
    open("delete-confirm", {
      data,
      onSubmit: async () => {
        await pointsApi.remove(record.point_id);
        notifyDataChanged("points");
      },
    });
  }

  return (
    <PageMain>
      <PageTitle>상벌점 관리</PageTitle>
      {user?.role === "teacher" && user.grade && user.class_no ? (
        <ThresholdAlerts grade={user.grade} classNo={user.class_no} />
      ) : null}
      {records.error ? <ErrorNotice onRetry={records.reload}>{records.error}</ErrorNotice> : null}
      {directory.error ? (
        <ErrorNotice onRetry={directory.reload}>{`학생 이름을 불러오지 못했습니다. ${directory.error}`}</ErrorNotice>
      ) : null}
      <GrantForm directory={directory} />
      <section aria-labelledby="points-list-title" className="flex flex-col gap-gutter-sm">
        <h2 id="points-list-title" className="font-headline text-headline-md text-on-surface">
          상벌점 내역
        </h2>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <GradeClassFilter filter={classFilter} />
          <select
            aria-label="상벌점 구분"
            className="min-h-10 pl-gutter-md pr-gutter-xl rounded-md border border-outline-variant/60 bg-surface-container-lowest font-label text-label-lg text-on-surface"
            value={kindFilter}
            onChange={(event) => setKindFilter(event.target.value as "" | PointType)}
          >
            <option value="">상점과 벌점</option>
            <option value="MERIT">상점만</option>
            <option value="DEMERIT">벌점만</option>
          </select>
          {!isHomeroom ? null : (
            <Button
              variant="secondary"
              size="compact"
              aria-pressed={mineOnly}
              onClick={() => setMineOnly((value) => !value)}
              className="gap-gutter-xs aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              <Icon name={mineOnly ? "check" : "person"} className="text-[18px] text-primary" />
              내가 부여한 내역만
            </Button>
          )}
          <div className="relative flex-1 min-w-[180px]">
            <Icon
              name="search"
              className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              placeholder="학생·규정 항목·사유 검색"
              aria-label="학생·규정 항목·사유 검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full min-h-10 pl-9 pr-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>
        {records.data?.truncated ? (
          <p role="note" className="font-body text-body-sm text-on-surface-variant">
            내역이 너무 많아 일부만 불러왔습니다. 보이지 않는 내역이 있을 수 있습니다.
          </p>
        ) : null}
        {records.data ? (
          <p role="status" className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {visible.length}건{range ? ` 중 ${range}` : ""}
          </p>
        ) : null}
        <div>
          <ul className="flex flex-col gap-gutter-sm lg:hidden">
            {visible.length === 0 ? (
              <li>
                <EmptyCard>{emptyText}</EmptyCard>
              </li>
            ) : null}
            {rows.map((record) => {
              const student = directory.labelOf(record.student_id);
              return (
                <li
                  key={record.point_id}
                  className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface tabular-nums">
                        {student}
                      </span>
                      <span className="font-body text-body-md text-on-surface">
                        {record.rule_name ?? record.reason}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "font-title text-title-md tabular-nums shrink-0",
                        pointTextClass[record.type],
                      )}
                    >
                      {pointLabel[record.type]} {formatPoints(record.type, record.points)}
                    </span>
                  </div>
                  {record.rule_name && record.reason ? (
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {record.reason}
                    </p>
                  ) : null}
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                      {formatKstDate(record.occurred_at)} · {record.assigned_by_name ?? "부여 교사 정보 없음"}
                    </span>
                    {canEdit(record) ? (
                      <RecordActions
                        label={`${student} ${record.rule_name ?? ""}`}
                        onEdit={() => edit(record)}
                        onRemove={() => remove(record)}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="bg-surface-container-lowest rounded-lg overflow-x-auto max-lg:hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  <th scope="col" className={headClass}>
                    발생일
                  </th>
                  <th scope="col" className={headClass}>
                    학생
                  </th>
                  <th scope="col" className={cn(headClass, "w-full")}>
                    생활규정 항목
                  </th>
                  <th scope="col" className={cn(headClass, "text-right")}>
                    점수
                  </th>
                  <th scope="col" className={headClass}>
                    부여 교사
                  </th>
                  <th scope="col" className={headClass}>
                    <span className="sr-only">작업</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant">
                {visible.length === 0 ? <EmptyRow colSpan={6}>{emptyText}</EmptyRow> : null}
                {rows.map((record) => {
                  const student = directory.labelOf(record.student_id);
                  return (
                    <tr key={record.point_id}>
                      <td className={cn(cellClass, "tabular-nums whitespace-nowrap")}>
                        {formatKstDate(record.occurred_at)}
                      </td>
                      <td
                        className={cn(
                          cellClass,
                          "font-title text-title-md text-on-surface tabular-nums whitespace-nowrap",
                        )}
                      >
                        {student}
                      </td>
                      <td className={cn(cellClass, "text-on-surface")}>
                        <div>{record.rule_name ?? record.reason}</div>
                        {record.rule_name && record.reason ? (
                          <div className="font-body text-body-sm text-on-surface-variant">
                            {record.reason}
                          </div>
                        ) : null}
                      </td>
                      <td className={cn(cellClass, "text-right whitespace-nowrap")}>
                        <Badge tone={pointTone[record.type]} className="tabular-nums">
                          {pointLabel[record.type]} {formatPoints(record.type, record.points)}
                        </Badge>
                      </td>
                      <td className={cn(cellClass, "whitespace-nowrap")}>
                        {record.assigned_by_name ?? "—"}
                      </td>
                      <td className={cn(cellClass, "text-right whitespace-nowrap")}>
                        {canEdit(record) ? (
                          <RecordActions
                            label={`${student} ${record.rule_name ?? ""}`}
                            onEdit={() => edit(record)}
                            onRemove={() => remove(record)}
                          />
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        {isAdmin ? null : (
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            내가 부여한 내역만 수정하거나 삭제할 수 있습니다.
          </p>
        )}
      </section>
    </PageMain>
  );
}

/** 담임 반에서 순벌점이 기준을 넘은 학생 */
function ThresholdAlerts({ grade, classNo }: { grade: number; classNo: number }) {
  const { year } = useAcademicYear();
  const [level, setLevel] = useState<10 | 20>(10);
  const alerts = useKeyedLoad(`threshold:${year}:${grade}:${classNo}:${level}`, () =>
    pointsApi.thresholdAlerts({ level, year, grade, class_no: classNo, size: 100 }),
  );
  useDataChanged("points", alerts.reload);

  return (
    <section
      aria-labelledby="threshold-title"
      className={cn(
        "rounded-md border p-gutter-md flex flex-col gap-gutter-sm",
        alerts.data && alerts.data.length > 0
          ? "bg-warning-container/60 border-warning/30"
          : "bg-surface-container-lowest border-outline-variant/40",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 id="threshold-title" className="font-title text-title-md text-on-surface tabular-nums">
          우리 반 순벌점 {level}점 이상{alerts.data ? ` ${alerts.data.length}명` : ""}
          <span className="block font-body text-body-sm text-on-surface-variant">
            순벌점은 벌점에서 상점을 뺀 점수입니다.
          </span>
        </h2>
        <div role="group" aria-label="순벌점 기준" className="flex items-center gap-gutter-xs">
          {([10, 20] as const).map((value) => (
            <Button
              key={value}
              variant="secondary"
              size="compact"
              label="md"
              aria-pressed={level === value}
              onClick={() => setLevel(value)}
              className="tabular-nums aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              {value}점 이상
            </Button>
          ))}
        </div>
      </div>
      {alerts.error ? <ErrorNotice onRetry={alerts.reload}>{alerts.error}</ErrorNotice> : null}
      {alerts.isLoading ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant">
          불러오는 중...
        </p>
      ) : alerts.data?.length === 0 ? (
        <p className="font-body text-body-sm text-on-surface-variant">해당하는 학생이 없습니다.</p>
      ) : alerts.data ? (
        <ul className="flex flex-wrap items-center gap-gutter-sm">
          {alerts.data.map((student) => (
            <li key={student.student_id}>
              <Link
                href={`/teacher/students/${student.student_id}`}
                className="min-h-10 inline-flex items-center gap-gutter-xs pl-gutter-sm pr-gutter-xs rounded-sm bg-warning-container text-on-warning-container font-label text-label-md tabular-nums hover:underline focus-visible:outline-2 outline-primary"
              >
                {student.name} {student.student_number} · 순벌점 {student.net_demerit}점
                <Icon name="chevron_right" className="text-[16px]" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function RecordActions({
  label,
  onEdit,
  onRemove,
}: {
  label: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-gutter-sm">
      <Button
        variant="text"
        size="compact"
        label="md"
        aria-label={`수정, ${label}`}
        onClick={onEdit}
        className="px-gutter-sm"
      >
        수정
      </Button>
      <Button
        variant="dangerText"
        size="compact"
        label="md"
        aria-label={`삭제, ${label}`}
        onClick={onRemove}
        className="px-gutter-sm"
      >
        삭제
      </Button>
    </span>
  );
}
