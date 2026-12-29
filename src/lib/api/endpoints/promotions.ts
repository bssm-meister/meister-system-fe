import { apiGet, apiPost } from "../client.ts";

export type SourceRosterStudent = {
  student_id: number;
  student_uid: string | null;
  name: string;
  current_grade: number;
  current_class: number;
  current_number: number;
  department: string | null;
  enrollment_status: string;
};

export type ConnectedAssignmentAction =
  | "PROMOTE"
  | "RETAIN"
  | "GRADUATE"
  | "LEAVE"
  | "TRANSFER_OUT"
  | "DROP_OUT";

export type ConnectedAssignmentEntry = {
  student_id?: number | null;
  current_grade?: number | null;
  current_class?: number | null;
  current_number?: number | null;
  next_grade?: number | null;
  next_class?: number | null;
  next_number?: number | null;
  department?: string | null;
  action?: ConnectedAssignmentAction | null;
};

export type ConnectedAssignmentsRequest = {
  target_year: number;
  entries: ConnectedAssignmentEntry[];
};

export type ConnectedAssignmentsResult = {
  roster_token: string;
  parsed_students_count: number;
};

export type ConnectedDraftRow = {
  key: string;
  student_id: number | null;
  student_uid: string | null;
  name: string;
  enrollment_status: string;
  current_grade: string;
  current_class: string;
  current_number: string;
  next_grade: string;
  next_class: string;
  next_number: string;
  department: string;
  action: "" | ConnectedAssignmentAction;
};

function parsePositiveInt(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isInteger(num) && num > 0 ? num : Number.NaN;
}

export function toConnectedDraftRows(students: SourceRosterStudent[]): ConnectedDraftRow[] {
  return students.map((student) => ({
    key: `student-${student.student_id}`,
    student_id: student.student_id,
    student_uid: student.student_uid,
    name: student.name,
    enrollment_status: student.enrollment_status,
    current_grade: String(student.current_grade),
    current_class: String(student.current_class),
    current_number: String(student.current_number),
    next_grade: "",
    next_class: "",
    next_number: "",
    department: student.department ?? "",
    action: "",
  }));
}

/** 다음 학년도 칸이나 처리 구분을 채운 행인지 */
export function hasNextAssignment(row: ConnectedDraftRow): boolean {
  return (
    row.action !== "" ||
    row.next_grade.trim() !== "" ||
    row.next_class.trim() !== "" ||
    row.next_number.trim() !== ""
  );
}

/** 저장해 두어야 할 행. 직접 추가한 행은 비어 있어도 남긴다. */
export function pickEditedRows(rows: ConnectedDraftRow[]): ConnectedDraftRow[] {
  return rows.filter((row) => row.student_id === null || hasNextAssignment(row));
}

/**
 * 방금 받은 명단에 입력해 둔 내용을 얹는다. 현재 학년·반·번호는 명단의 값을 쓰고,
 * 명단에서 빠진 학생의 입력은 버린다.
 */
export function mergeDraftRows(
  roster: ConnectedDraftRow[],
  edited: ConnectedDraftRow[],
): ConnectedDraftRow[] {
  const byKey = new Map(edited.map((row) => [row.key, row]));
  return [
    ...roster.map((row) => {
      const saved = byKey.get(row.key);
      return saved
        ? {
            ...row,
            next_grade: saved.next_grade,
            next_class: saved.next_class,
            next_number: saved.next_number,
            action: saved.action,
          }
        : row;
    }),
    ...edited.filter((row) => row.student_id === null),
  ];
}

export function applyDefaultPromotions(rows: ConnectedDraftRow[]): ConnectedDraftRow[] {
  return rows.map((row) => {
    if (
      row.action === "LEAVE" ||
      row.action === "TRANSFER_OUT" ||
      row.action === "DROP_OUT" ||
      row.action === "RETAIN"
    ) {
      return row;
    }
    const currentGrade = parsePositiveInt(row.current_grade);
    if (currentGrade === 1 || currentGrade === 2) {
      return {
        ...row,
        next_grade: String(currentGrade + 1),
        next_class: row.next_class.trim() || row.current_class,
        next_number: row.next_number.trim() || row.current_number,
        action: "PROMOTE",
      };
    }
    if (currentGrade === 3 && !row.next_grade.trim() && !row.next_class.trim() && !row.next_number.trim()) {
      return {
        ...row,
        action: "GRADUATE",
      };
    }
    return row;
  });
}

export function applyThirdGradeGraduation(rows: ConnectedDraftRow[]): ConnectedDraftRow[] {
  return rows.map((row) => {
    const currentGrade = parsePositiveInt(row.current_grade);
    if (currentGrade !== 3) return row;
    return {
      ...row,
      next_grade: "",
      next_class: "",
      next_number: "",
      action: "GRADUATE",
    };
  });
}

export function deriveConnectedAction(
  currentGrade: number | null,
  nextGrade: number | null,
  explicitAction?: "" | ConnectedAssignmentAction | null,
): ConnectedAssignmentAction | null {
  if (explicitAction) return explicitAction;
  if (nextGrade === null) {
    return currentGrade === 3 ? "GRADUATE" : null;
  }
  if (currentGrade === null) return null;
  if (nextGrade === currentGrade + 1) return "PROMOTE";
  if (nextGrade === currentGrade) return "RETAIN";
  return null;
}

export function validateAndBuildConnectedEntries(rows: ConnectedDraftRow[]): {
  entries: ConnectedAssignmentEntry[];
  errors: string[];
} {
  const entries: ConnectedAssignmentEntry[] = [];
  const errors: string[] = [];
  const seenStudents = new Set<string>();
  const seenTargets = new Set<string>();

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const label = row.name.trim() || `${i + 1}번째 행`;

    const hasNextAny =
      row.next_grade.trim() !== "" ||
      row.next_class.trim() !== "" ||
      row.next_number.trim() !== "";
    const hasAction = row.action !== "";

    if (!hasNextAny && !hasAction) {
      continue;
    }

    const curGrade = parsePositiveInt(row.current_grade);
    const curClass = parsePositiveInt(row.current_class);
    const curNumber = parsePositiveInt(row.current_number);

    if (
      curGrade === null ||
      Number.isNaN(curGrade) ||
      curGrade < 1 ||
      curGrade > 3 ||
      curClass === null ||
      Number.isNaN(curClass) ||
      curClass > 127 ||
      curNumber === null ||
      Number.isNaN(curNumber) ||
      curNumber > 127
    ) {
      errors.push(`${label}: 현재 학년·반·번호를 올바르게 입력해 주세요.`);
      continue;
    }

    const studentKey = row.student_id
      ? `id:${row.student_id}`
      : `seat:${curGrade}-${curClass}-${curNumber}`;
    if (seenStudents.has(studentKey)) {
      errors.push(`${label}: 중복된 현재 학년도 학생 정보입니다.`);
      continue;
    }
    seenStudents.add(studentKey);

    if (
      row.action === "LEAVE" ||
      row.action === "TRANSFER_OUT" ||
      row.action === "DROP_OUT"
    ) {
      if (hasNextAny) {
        errors.push(`${label}: 휴학·전출·자퇴 학생은 다음 학년도 반편성을 비워 두어야 합니다.`);
        continue;
      }
      entries.push({
        ...(row.student_id ? { student_id: row.student_id } : {}),
        current_grade: curGrade,
        current_class: curClass,
        current_number: curNumber,
        next_grade: null,
        next_class: null,
        next_number: null,
        department: row.department.trim() || null,
        action: row.action,
      });
      continue;
    }

    if (row.action === "GRADUATE" && !hasNextAny) {
      if (curGrade !== 3) {
        errors.push(`${label}: 3학년 학생만 졸업 처리할 수 있습니다.`);
        continue;
      }
      entries.push({
        ...(row.student_id ? { student_id: row.student_id } : {}),
        current_grade: curGrade,
        current_class: curClass,
        current_number: curNumber,
        next_grade: null,
        next_class: null,
        next_number: null,
        department: row.department.trim() || null,
        action: "GRADUATE",
      });
      continue;
    }

    const nextGrade = parsePositiveInt(row.next_grade);
    const nextClass = parsePositiveInt(row.next_class);
    const nextNumber = parsePositiveInt(row.next_number);

    if (nextGrade === null || nextClass === null || nextNumber === null) {
      errors.push(`${label}: 다음 학년도 학년·반·번호를 모두 입력하거나 모두 비워 주세요.`);
      continue;
    }
    if (
      Number.isNaN(nextGrade) ||
      nextGrade < 1 ||
      nextGrade > 3 ||
      Number.isNaN(nextClass) ||
      nextClass < 1 ||
      nextClass > 127 ||
      Number.isNaN(nextNumber) ||
      nextNumber < 1 ||
      nextNumber > 127
    ) {
      errors.push(`${label}: 유효하지 않은 다음 학년도 학년·반·번호입니다.`);
      continue;
    }

    const derived = deriveConnectedAction(curGrade, nextGrade, row.action);
    if (!derived) {
      errors.push(`${label}: 유효하지 않은 진급 학년입니다. (${curGrade}학년 → ${nextGrade}학년)`);
      continue;
    }
    if (row.action === "PROMOTE" && nextGrade !== curGrade + 1) {
      errors.push(`${label}: 진급은 현재 학년 + 1학년으로만 배정할 수 있습니다.`);
      continue;
    }
    if (row.action === "RETAIN" && nextGrade !== curGrade) {
      errors.push(`${label}: 유급은 현재 학년과 같은 학년으로만 배정할 수 있습니다.`);
      continue;
    }
    if (row.action === "GRADUATE") {
      errors.push(`${label}: 졸업 학생은 다음 학년도 반편성을 비워 두어야 합니다.`);
      continue;
    }

    const seatKey = `${nextGrade}-${nextClass}-${nextNumber}`;
    if (seenTargets.has(seatKey)) {
      errors.push(
        `${label}: 중복된 진급 반·번호 배정이 있습니다. (${nextGrade}학년 ${nextClass}반 ${nextNumber}번)`,
      );
      continue;
    }
    seenTargets.add(seatKey);

    entries.push({
      ...(row.student_id ? { student_id: row.student_id } : {}),
      current_grade: curGrade,
      current_class: curClass,
      current_number: curNumber,
      next_grade: nextGrade,
      next_class: nextClass,
      next_number: nextNumber,
      department: row.department.trim() || null,
      action: derived,
    });
  }

  if (errors.length === 0 && entries.length === 0) {
    errors.push("진급·반편성할 학생을 1명 이상 입력해 주세요.");
  }

  return { entries, errors };
}

export const promotionsApi = {
  sourceRoster: async (targetYear: number): Promise<SourceRosterStudent[]> => {
    const raw = await apiGet<SourceRosterStudent[] | { students?: SourceRosterStudent[] }>(
      "/admin/promotions/source-roster",
      { target_year: targetYear },
    );
    return Array.isArray(raw) ? raw : (raw?.students ?? []);
  },

  submitConnectedAssignments: (body: ConnectedAssignmentsRequest) =>
    apiPost<ConnectedAssignmentsResult>("/admin/promotions/assignments/connected", body),
};
