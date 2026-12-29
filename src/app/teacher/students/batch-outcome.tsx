import type { StudentOption } from "./students";

/** 여러 명을 한 번에 처리하다 일부가 빠졌을 때의 결과 */
export type BatchOutcome = {
  total: number;
  succeeded: number;
  /** 처리되지 않은 학생. 누구인지 알 수 없으면 null */
  failed: Array<{ student: StudentOption; reason: string | null }> | null;
};

/** 성공한 학생 목록만 알려 주는 응답에서 빠진 학생을 가려낸다. 모두 성공했으면 null */
export function readBatchOutcome(
  students: StudentOption[],
  succeededIds: number[],
  succeeded: number,
): BatchOutcome | null {
  if (succeeded >= students.length) return null;
  const failed = students.filter((student) => !succeededIds.includes(student.student_id));
  return {
    total: students.length,
    succeeded,
    failed:
      failed.length === students.length - succeeded
        ? failed.map((student) => ({ student, reason: null }))
        : null,
  };
}

/** 이미 처리된 학생을 다시 보내지 않도록, 실패한 학생만 골라 둘 때 쓴다. */
export function failedStudents(outcome: BatchOutcome): StudentOption[] {
  return outcome.failed?.map(({ student }) => student) ?? [];
}

export function BatchOutcomeNotice({ outcome }: { outcome: BatchOutcome }) {
  return (
    <div
      role="alert"
      className="rounded-md bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs font-body text-body-sm"
    >
      <p className="font-label text-label-lg tabular-nums">
        {outcome.total}명 중 {outcome.succeeded}명만 등록되었습니다.
      </p>
      {outcome.failed ? (
        <>
          <ul className="flex flex-col gap-0.5 max-h-32 overflow-y-auto tabular-nums">
            {outcome.failed.map(({ student, reason }) => (
              <li key={student.student_id}>
                {student.name} {student.code}: {reason ?? "사유가 전달되지 않았습니다."}
              </li>
            ))}
          </ul>
          <p>등록되지 않은 학생만 선택해 두었습니다. 내용을 확인한 뒤 다시 등록해 주세요.</p>
        </>
      ) : (
        <p>
          누가 빠졌는지 확인할 수 없어 선택을 모두 해제했습니다. 목록에서 확인한 뒤 빠진 학생만 다시
          등록해 주세요.
        </p>
      )}
    </div>
  );
}
