import type { BadgeTone } from "@/components/ui/badge";
import { fetchAllPages, teacherApi } from "@/lib/api";
import type { TeacherStudentRow } from "@/lib/api/endpoints/teacher";

export type ClassStudentRow = TeacherStudentRow;

/** 학생을 고르거나 이름으로 보일 때 쓰는 최소 정보 */
export type StudentOption = {
  student_id: number;
  name: string;
  /** 학번. 예: 2104 */
  code: string;
};

export function certStatusTone(status: string): BadgeTone {
  if (status === "달성" || status === "인증 가능") return "success";
  if (status === "심사진행중" || status === "검토중") return "info";
  return "warning";
}

export function formatStudentCode(grade: number, classNo: number, num: number): string {
  return `${grade}${classNo}${String(num).padStart(2, "0")}`;
}

/** 전교생 목록을 학번 순으로 끝까지 가져온다. */
export async function loadStudents(year: number) {
  const result = await fetchAllPages(
    async (page, size) => {
      const res = await teacherApi.students({ year, scope: "all", page, size });
      return {
        items: res.data ?? [],
        total: res.metadata?.total_elements as number | undefined,
      };
    },
    { key: (row) => row.student_id },
  );
  return {
    ...result,
    items: result.items.sort(
      (a, b) => a.grade - b.grade || a.class_no - b.class_no || a.number - b.number,
    ),
  };
}
