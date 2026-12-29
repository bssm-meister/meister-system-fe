"use client";

import { useState } from "react";
import { Icon } from "./icon";

export type FieldProblem = {
  /** 잘못된 입력칸의 id */
  id: string;
  message: string;
};

/** 어느 칸이 왜 잘못되었는지 그 칸 아래에 보이고, 바로 고칠 수 있게 커서를 옮긴다. */
export function useFieldProblem() {
  const [problem, setProblem] = useState<FieldProblem | null>(null);

  return {
    problem,
    clear: () => setProblem(null),
    report: (next: FieldProblem) => {
      setProblem(next);
      requestAnimationFrame(() => document.getElementById(next.id)?.focus());
    },
    /** 입력칸에 펼쳐 넣는다 */
    invalidProps: (id: string) =>
      problem?.id === id
        ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` }
        : {},
    /** FilePicker의 errorId로 넘긴다 */
    errorIdOf: (id: string) => (problem?.id === id ? `${id}-error` : undefined),
  };
}

/** 입력칸 바로 아래에 둔다. 그 칸의 문제가 아니면 아무것도 보이지 않는다. */
export function FieldError({ problem, id }: { problem: FieldProblem | null; id: string }) {
  if (problem?.id !== id) return null;
  return (
    <p
      id={`${id}-error`}
      role="alert"
      className="flex items-start gap-gutter-xs font-body text-body-sm text-error"
    >
      <Icon name="error" className="text-[16px] shrink-0 mt-0.5" />
      <span className="min-w-0">{problem.message}</span>
    </p>
  );
}
