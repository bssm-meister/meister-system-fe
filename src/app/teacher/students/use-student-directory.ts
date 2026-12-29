import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { useAcademicYear } from "@/lib/api";
import { formatStudentCode, loadStudents, type StudentOption } from "./students";

export type DirectoryStudent = StudentOption & {
  grade: number;
  class_no: number;
  net_demerit: number;
};

/** 전교생 명단. 학생을 고르는 입력과, 학생 번호만 있는 기록에 이름을 붙일 때 쓴다. */
export function useStudentDirectory() {
  const { year } = useAcademicYear();
  const { data, error, isLoading, reload } = useKeyedLoad(`students:${year}`, async () => {
    const { items, truncated } = await loadStudents(year);
    const byId = new Map<number, DirectoryStudent>(
      items.map((row) => [
        row.student_id,
        {
          student_id: row.student_id,
          name: row.name,
          code: formatStudentCode(row.grade, row.class_no, row.number),
          grade: row.grade,
          class_no: row.class_no,
          net_demerit: row.net_demerit,
        },
      ]),
    );
    return { students: [...byId.values()], byId, truncated };
  });

  /** 화면에 보일 이름과 학번. 명단에 없는 학생도 내부 번호는 보이지 않는다. */
  function labelOf(studentId: number): string {
    const student = data?.byId.get(studentId);
    if (student) return `${student.name} ${student.code}`;
    return isLoading ? "이름 불러오는 중" : error ? "이름을 불러오지 못한 학생" : "명단에 없는 학생";
  }

  return {
    students: data?.students ?? [],
    byId: data?.byId ?? null,
    truncated: data?.truncated ?? false,
    error,
    isLoading,
    reload,
    labelOf,
  };
}

export type StudentDirectory = ReturnType<typeof useStudentDirectory>;
