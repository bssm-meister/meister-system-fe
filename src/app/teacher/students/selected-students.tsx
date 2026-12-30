import { Icon } from "@/components/ui/icon";
import { groupByClass, type StudentOption } from "./students";

/** 고른 학생을 반끼리 모두 보여 준다. 이름을 누르면 선택에서 뺀다. */
export function SelectedStudents<T extends StudentOption>({
  students,
  onRemove,
}: {
  students: T[];
  onRemove: (student: T) => void;
}) {
  return (
    <ul aria-label="선택한 학생" className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
      {groupByClass(students).map(({ label, students: members }) => (
        <li key={label} className="flex flex-wrap items-center gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface-variant whitespace-nowrap">
            {label}
          </span>
          {members.map((student) => (
            <button
              key={student.student_id}
              type="button"
              aria-label={`${student.name} ${student.code} 선택 해제`}
              onClick={() => onRemove(student)}
              className="inline-flex items-center gap-0.5 min-h-8 pl-gutter-sm pr-1.5 rounded-full bg-primary-soft text-primary font-label text-label-md tabular-nums hover:bg-primary/15 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              {student.name}
              {members.some((other) => other !== student && other.name === student.name)
                ? ` ${student.code}`
                : null}
              <Icon name="close" className="text-[14px]" />
            </button>
          ))}
        </li>
      ))}
    </ul>
  );
}
