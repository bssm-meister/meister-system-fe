"use client";

import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

const students = [
  { number: "01", name: "강민서", studentId: "2101" },
  { number: "04", name: "정우진", studentId: "2104" },
  { number: "07", name: "김민준", studentId: "2107" },
  { number: "12", name: "한소희", studentId: "2112" },
].map((student) => ({ ...student, neisKey: `NEIS-2026-${student.studentId}` }));

const classSize = 32;

const filters = [
  {
    label: "학교 선택",
    options: ["부산소프트웨어마이스터고"],
    className: "max-lg:hidden",
  },
  { label: "학년도 선택", options: ["2026 학년도", "2025 학년도"], className: "max-lg:col-span-2" },
  { label: "학년 선택", options: ["1학년", "2학년", "3학년"], initial: "2학년" },
  { label: "반 선택", options: ["1반", "2반", "3반", "4반"] },
];

const cellClass = "px-gutter-md py-gutter-sm whitespace-nowrap";
const headClass = cn(cellClass, "font-label text-label-md text-on-surface-variant");

export function NeisSection() {
  const { open } = useDialog();

  function registerClass() {
    open("batch-progress", {
      data: {
        title: "학급 학생 등록 중",
        done: 20,
        total: classSize,
        unit: "명",
        logs: [
          `[22:08:11] 2학년 1반 명단 검증 완료 (${classSize}명)`,
          "[22:08:14] 강민서(2101) 등록",
          "[22:08:15] 정우진(2104) 등록",
          "[22:08:16] 김민준(2107) 등록 중...",
        ],
      },
    });
  }

  return (
    <Card aria-label="NEIS 학급 조회" className="gap-gutter-sm lg:gap-gutter-md">
      <CardHeader title="NEIS 학급 조회" divided={false}>
        <span className="font-label text-label-md text-on-surface-variant tabular-nums">
          총 {classSize}명 조회됨
        </span>
      </CardHeader>
      <div className="max-lg:grid max-lg:grid-cols-4 lg:flex lg:flex-wrap lg:items-center gap-gutter-xs lg:gap-gutter-sm">
        {filters.map(({ label, options, initial, className }) => (
          <select
            key={label}
            aria-label={label}
            defaultValue={initial}
            className={cn(
              "min-h-10 pl-gutter-sm lg:pl-gutter-md pr-6 lg:pr-gutter-xl py-gutter-xs rounded-sm lg:rounded-md border border-outline-variant lg:border-outline-variant/50 bg-surface-container-low font-label text-label-md lg:text-label-lg text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40",
              className,
            )}
          >
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        ))}
        <Button
          variant="tonal"
          size="compact"
          dialog="neis-preview"
          className="gap-gutter-xs max-lg:col-span-4 max-lg:mt-gutter-xs max-lg:rounded-sm"
        >
          <Icon name="search" className="text-[18px]" />
          조회
        </Button>
      </div>
      <ul className="flex flex-col gap-gutter-xs pt-gutter-xs lg:hidden">
        {students.map(({ number, name, studentId, neisKey }) => (
          <li
            key={studentId}
            className="rounded-sm bg-surface-container-low p-gutter-sm flex items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-lg text-on-surface">
                {number} · {name} ({studentId})
              </span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                {neisKey}
              </span>
            </div>
            <Badge tone="primary" size="sm">
              신규 등록
            </Badge>
          </li>
        ))}
      </ul>
      <table className="w-full border-collapse text-left max-lg:hidden">
        <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
          <tr>
            {["번호", "이름", "학번", "NEIS 고유 키"].map((column) => (
              <th key={column} scope="col" className={headClass}>
                {column}
              </th>
            ))}
            <th scope="col" className={cn(headClass, "text-right")}>
              등록 상태
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface tabular-nums">
          {students.map(({ number, name, studentId, neisKey }) => (
            <tr key={studentId}>
              <td className={cn(cellClass, "text-on-surface-variant")}>{number}</td>
              <td className={cn(cellClass, "font-title text-title-md")}>{name}</td>
              <td className={cellClass}>{studentId}</td>
              <td className={cn(cellClass, "font-mono text-label-md text-on-surface-variant")}>
                {neisKey}
              </td>
              <td className={cn(cellClass, "text-right")}>
                <Badge tone="primary">신규 등록</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:pt-gutter-xs">
        <span className="font-body text-body-sm text-on-surface-variant tabular-nums max-lg:hidden">
          2학년 1반 전체 {classSize}명 중 상위 {students.length}명 미리보기
        </span>
        <Button
          onClick={registerClass}
          className="gap-gutter-xs tabular-nums max-lg:w-full max-lg:min-h-11 max-lg:rounded-sm"
        >
          <Icon name="group_add" className="text-[18px]" />
          학급 학생 일괄 등록 ({classSize}명)
        </Button>
      </div>
    </Card>
  );
}
