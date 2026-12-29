import type { BadgeTone } from "@/components/ui/badge";
import { fetchAllPages } from "../../../lib/api/paging.ts";
import {
  teacherApi,
  type TeacherStudentRow,
  type TeacherStudentSortBy,
} from "../../../lib/api/endpoints/teacher.ts";

export type ClassStudentRow = TeacherStudentRow;
export type StudentSortBy = TeacherStudentSortBy;

export const STUDENT_PICKER_PAGE_SIZE = 30;

/** 학생을 고르거나 이름으로 보일 때 쓰는 최소 정보 */
export type StudentOption = {
  student_id: number;
  name: string;
  /** 학번. 예: 2104 */
  code: string;
};

export type PickerStudentOption = StudentOption & {
  grade: number;
  class_no: number;
};

export function certStatusTone(status: string): BadgeTone {
  if (status === "달성" || status === "인증 가능") return "success";
  if (status === "심사진행중" || status === "검토중") return "info";
  return "warning";
}

export function formatStudentCode(grade: number, classNo: number, num: number): string {
  return `${grade}${classNo}${String(num).padStart(2, "0")}`;
}

export function toPickerStudentOption(
  row: Pick<TeacherStudentRow, "student_id" | "name" | "grade" | "class_no" | "number">,
): PickerStudentOption {
  return {
    student_id: row.student_id,
    name: row.name,
    code: formatStudentCode(row.grade, row.class_no, row.number),
    grade: row.grade,
    class_no: row.class_no,
  };
}

export function mergeUniqueStudents<T extends { student_id: number }>(
  existing: T[],
  incoming: T[],
): T[] {
  const byId = new Map<number, T>();
  for (const item of existing) byId.set(item.student_id, item);
  for (const item of incoming) {
    if (!byId.has(item.student_id)) {
      byId.set(item.student_id, item);
    }
  }
  return [...byId.values()];
}

export function filterStudentOptions<
  T extends StudentOption & { grade?: number; class_no?: number },
>(
  students: T[],
  filter: { grade?: number | null; classNo?: number | null; query?: string },
): T[] {
  const grade = filter.grade ?? null;
  const classNo = filter.classNo ?? null;
  const keyword = (filter.query ?? "").trim().toLowerCase();

  return students.filter((student) => {
    if (grade !== null && student.grade !== grade) return false;
    if (classNo !== null && student.class_no !== classNo) return false;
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

export function sliceStudentPage<T>(
  items: T[],
  page: number,
  size = STUDENT_PICKER_PAGE_SIZE,
): { items: T[]; total: number; hasMore: boolean } {
  const safePage = Math.max(1, Math.trunc(page));
  const safeSize = Math.max(1, Math.trunc(size));
  const shown = items.slice(0, safePage * safeSize);
  return {
    items: shown,
    total: items.length,
    hasMore: shown.length < items.length,
  };
}

export async function loadStudentPickerServerPage(params: {
  year: number;
  grade?: number | null;
  classNo?: number | null;
  query?: string;
  page: number;
  size?: number;
  fetcher?: typeof teacherApi.students;
}): Promise<{
  items: PickerStudentOption[];
  total: number | null;
  hasMore: boolean;
}> {
  const size = params.size ?? STUDENT_PICKER_PAGE_SIZE;
  const page = Math.max(1, Math.trunc(params.page));
  const search = params.query?.trim() || undefined;
  const fetchStudents = params.fetcher ?? teacherApi.students;

  const res = await fetchStudents({
    year: params.year,
    scope: "all",
    ...(params.grade ? { grade: params.grade } : {}),
    ...(params.classNo ? { class_no: params.classNo } : {}),
    ...(search ? { search } : {}),
    page,
    size,
  });

  const rows = (res.data ?? []).map(toPickerStudentOption);
  const metadata = res.metadata as { total_elements?: unknown; has_next?: unknown } | null | undefined;
  const total =
    typeof metadata?.total_elements === "number" && Number.isFinite(metadata.total_elements)
      ? metadata.total_elements
      : null;
  const hasMore =
    typeof metadata?.has_next === "boolean"
      ? metadata.has_next
      : total !== null
        ? page * size < total
        : rows.length >= size;

  return { items: rows, total, hasMore };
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

export function filterAndSortRoster<
  T extends Pick<
    TeacherStudentRow,
    "student_id" | "name" | "grade" | "class_no" | "number" | "total_score" | "cert_status"
  >,
>(
  students: T[],
  params: {
    grade?: number | null;
    classNo?: number | null;
    certStatus?: string;
    query?: string;
    sortBy?: StudentSortBy;
  },
): T[] {
  const grade = params.grade ?? null;
  const classNo = params.classNo ?? null;
  const certStatus = params.certStatus ?? "";
  const keyword = (params.query ?? "").trim().toLowerCase();

  const filtered = students.filter((student) => {
    if (grade !== null && student.grade !== grade) return false;
    if (classNo !== null && student.class_no !== classNo) return false;
    if (certStatus && student.cert_status !== certStatus) return false;
    if (!keyword) return true;
    const code = formatStudentCode(student.grade, student.class_no, student.number);
    return `${student.name} ${code}`.toLowerCase().includes(keyword);
  });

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
