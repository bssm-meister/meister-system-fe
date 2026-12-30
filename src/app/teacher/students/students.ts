import { fetchAllPages } from "../../../lib/api/paging.ts";
import {
  teacherApi,
  type TeacherStudentRow,
  type TeacherStudentSortBy,
} from "../../../lib/api/endpoints/teacher.ts";

export type ClassStudentRow = TeacherStudentRow;
export type StudentSortBy = TeacherStudentSortBy;

export type RosterSortKey =
  | "student_number"
  | "name"
  | "total_score"
  | "pending_submissions"
  | "volunteer_hours"
  | "net_demerit"
  | "cert_status";

export type SortDirection = "asc" | "desc";

/** 학생을 고르거나 이름으로 보일 때 쓰는 최소 정보 */
export type StudentOption = {
  student_id: number;
  name: string;
  /** 학번. 예: 2104 */
  code: string;
};

export function formatStudentCode(grade: number, classNo: number, num: number): string {
  return `${grade}${classNo}${String(num).padStart(2, "0")}`;
}

/** 학번으로 만든 반 이름. 예: 2104 → 2학년 1반 */
export function classLabelOf(code: string): string {
  const [, grade, classNo] = /^(\d)(\d+)\d{2}$/.exec(code) ?? [];
  return grade ? `${grade}학년 ${classNo}반` : "반 정보 없음";
}

/** 학번 순으로 늘어놓고 반끼리 묶는다. */
export function groupByClass<T extends StudentOption>(
  students: T[],
): Array<{ label: string; students: T[] }> {
  const groups = new Map<string, T[]>();
  const sorted = [...students].sort((a, b) =>
    a.code.localeCompare(b.code, "ko", { numeric: true }),
  );
  for (const student of sorted) {
    const label = classLabelOf(student.code);
    groups.set(label, [...(groups.get(label) ?? []), student]);
  }
  return [...groups].map(([label, members]) => ({ label, students: members }));
}

export function filterStudentOptions<
  T extends StudentOption & { grade?: number; class_no?: number; net_demerit?: number },
>(
  students: T[],
  filter: {
    grade?: number | null;
    classNo?: number | null;
    grades?: number[];
    classNos?: number[];
    /** 순벌점이 이 점수 이상인 학생만. 0이면 거르지 않는다. */
    minDemerit?: number;
    query?: string;
  },
): T[] {
  const grades =
    filter.grades ?? (filter.grade !== null && filter.grade !== undefined ? [filter.grade] : []);
  const classNos =
    filter.classNos ??
    (filter.classNo !== null && filter.classNo !== undefined ? [filter.classNo] : []);
  const minDemerit = filter.minDemerit ?? 0;
  const keyword = (filter.query ?? "").trim().toLowerCase();

  return students.filter((student) => {
    if (grades.length > 0 && (student.grade === undefined || !grades.includes(student.grade))) {
      return false;
    }
    if (
      classNos.length > 0 &&
      (student.class_no === undefined || !classNos.includes(student.class_no))
    ) {
      return false;
    }
    if (minDemerit > 0 && (student.net_demerit ?? 0) < minDemerit) return false;
    if (!keyword) return true;
    const classTag =
      student.grade !== undefined && student.class_no !== undefined
        ? `${student.grade}-${student.class_no}`
        : "";
    return (
      student.name.toLowerCase().includes(keyword) ||
      student.code.toLowerCase().includes(keyword) ||
      classTag.includes(keyword)
    );
  });
}

export function getClassOptionsForGrade(
  students: Array<{ grade?: number; class_no?: number }>,
  grade?: number | null,
): number[] {
  const classes = new Set<number>();
  for (const student of students) {
    if (grade !== null && grade !== undefined && student.grade !== grade) continue;
    if (typeof student.class_no === "number" && student.class_no > 0) {
      classes.add(student.class_no);
    }
  }
  return [...classes].sort((a, b) => a - b);
}

export function sortStudents<
  T extends Pick<TeacherStudentRow, "student_id" | "grade" | "class_no" | "number" | "total_score">,
>(items: T[], sortBy: StudentSortBy = "student_number"): T[] {
  const byNumber = (a: T, b: T) =>
    a.grade - b.grade || a.class_no - b.class_no || a.number - b.number || a.student_id - b.student_id;

  return [...items].sort((a, b) => {
    if (sortBy === "score_desc") {
      return b.total_score - a.total_score || byNumber(a, b);
    }
    if (sortBy === "score_asc") {
      return a.total_score - b.total_score || byNumber(a, b);
    }
    return byNumber(a, b);
  });
}

function certStatusRank(status: string): number {
  if (status === "달성" || status === "인증 가능") return 0;
  if (status === "검토중" || status === "심사진행중" || status === "판정 전") return 1;
  return 2;
}

type RosterSortable = Pick<
  TeacherStudentRow,
  "student_id" | "name" | "grade" | "class_no" | "number" | "total_score" | "cert_status"
> &
  Partial<Pick<TeacherStudentRow, "pending_submissions" | "volunteer_hours" | "net_demerit">>;

export function sortRoster<T extends RosterSortable>(
  items: T[],
  sortKey: RosterSortKey = "student_number",
  sortDir: SortDirection = "asc",
): T[] {
  const byNumber = (a: T, b: T) =>
    a.grade - b.grade || a.class_no - b.class_no || a.number - b.number || a.student_id - b.student_id;
  const dir = sortDir === "desc" ? -1 : 1;

  return [...items].sort((a, b) => {
    let cmp = 0;
    if (sortKey === "student_number") {
      cmp = byNumber(a, b);
    } else if (sortKey === "name") {
      cmp = a.name.localeCompare(b.name, "ko");
    } else if (sortKey === "total_score") {
      cmp = a.total_score - b.total_score;
    } else if (sortKey === "pending_submissions") {
      cmp = (a.pending_submissions ?? 0) - (b.pending_submissions ?? 0);
    } else if (sortKey === "volunteer_hours") {
      cmp = (a.volunteer_hours ?? 0) - (b.volunteer_hours ?? 0);
    } else if (sortKey === "net_demerit") {
      cmp = (a.net_demerit ?? 0) - (b.net_demerit ?? 0);
    } else if (sortKey === "cert_status") {
      cmp = certStatusRank(a.cert_status) - certStatusRank(b.cert_status);
    }
    if (cmp !== 0) return cmp * dir;
    return byNumber(a, b);
  });
}

export function filterAndSortRoster<T extends RosterSortable>(
  students: T[],
  params: {
    grade?: number | null;
    classNo?: number | null;
    grades?: number[];
    classNos?: number[];
    certStatus?: string;
    onlyPending?: boolean;
    minDemerit?: number;
    query?: string;
    sortBy?: StudentSortBy;
    sortKey?: RosterSortKey;
    sortDir?: SortDirection;
  },
): T[] {
  const grades = params.grades ?? (params.grade !== null && params.grade !== undefined ? [params.grade] : []);
  const classNos =
    params.classNos ?? (params.classNo !== null && params.classNo !== undefined ? [params.classNo] : []);
  const certStatus = params.certStatus ?? "";
  const minDemerit = params.minDemerit ?? 0;
  const keyword = (params.query ?? "").trim().toLowerCase();

  const filtered = students.filter((student) => {
    if (grades.length > 0 && !grades.includes(student.grade)) return false;
    if (classNos.length > 0 && !classNos.includes(student.class_no)) return false;
    if (certStatus && student.cert_status !== certStatus) return false;
    if (params.onlyPending && (student.pending_submissions ?? 0) <= 0) return false;
    if (minDemerit > 0 && (student.net_demerit ?? 0) < minDemerit) return false;
    if (!keyword) return true;
    const code = formatStudentCode(student.grade, student.class_no, student.number);
    return `${student.name} ${code}`.toLowerCase().includes(keyword);
  });

  if (params.sortKey) {
    return sortRoster(filtered, params.sortKey, params.sortDir ?? "asc");
  }
  return sortStudents(filtered, params.sortBy ?? "student_number");
}

/** 전교생 목록을 지정된 정렬 순으로 끝까지 가져온다. */
export async function loadStudents(year: number, sortBy: StudentSortBy = "student_number") {
  const result = await fetchAllPages(
    async (page, size) => {
      const res = await teacherApi.students({
        year,
        scope: "all",
        sort_by: sortBy,
        page,
        size,
      });
      return {
        items: res.data ?? [],
        total: res.metadata?.total_elements as number | undefined,
      };
    },
    { key: (row) => row.student_id },
  );
  return {
    ...result,
    items: sortStudents(result.items, sortBy),
  };
}
