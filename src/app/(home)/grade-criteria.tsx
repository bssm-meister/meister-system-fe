"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { PreviewDialog } from "@/components/ui/preview-dialog";
import { criteriaPdfName, criteriaPdfs, type CriteriaPdf } from "@/lib/criteria-pdf";

/** 누르면 그 학년의 세부 기준 PDF를 보거나 내려받는 버튼들 */
export function GradeCriteriaButtons() {
  const [selected, setSelected] = useState<CriteriaPdf | null>(null);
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
        {criteriaPdfs.map((item) => (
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
              download={criteriaPdfName(selected)}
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
