"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { PreviewDialog } from "@/components/ui/preview-dialog";

/** 학년별 세부 기준 PDF. 기준이 바뀌면 `public/criteria`에 새 파일을 넣고 여기를 고친다. */
const criteria = [
  { grade: 1, year: 2026, url: "/criteria/2026-grade-1.pdf" },
  { grade: 2, year: 2026, url: "/criteria/2026-grade-2.pdf" },
  { grade: 3, year: 2026, url: "/criteria/2026-grade-3.pdf" },
];

/** 누르면 그 학년의 세부 기준 PDF를 보거나 내려받는 버튼들 */
export function GradeCriteriaButtons() {
  const [selected, setSelected] = useState<(typeof criteria)[number] | null>(null);
  const labelId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-wrap items-center justify-end gap-x-gutter-md gap-y-gutter-xs"
    >
      <span id={labelId} className="font-label text-label-lg text-on-surface-variant">
        학년별 기준 PDF
      </span>
      <span className="flex gap-gutter-sm">
        {criteria.map((item) => (
          <button
            key={item.grade}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setSelected(item)}
            className={buttonClass({ variant: "secondary", size: "cta" })}
          >
            {item.grade}학년
          </button>
        ))}
      </span>
      {selected ? (
        <PreviewDialog
          title={`${selected.year}학년도 ${selected.grade}학년 세부 기준`}
          url={selected.url}
          type="application/pdf"
          download={
            <a
              href={selected.url}
              download={`${selected.year}학년도 마이스터 역량 인증제 세부 기준(${selected.grade}학년).pdf`}
              className={buttonClass({ variant: "text", size: "compact", pill: true })}
            >
              내려받기
            </a>
          }
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
