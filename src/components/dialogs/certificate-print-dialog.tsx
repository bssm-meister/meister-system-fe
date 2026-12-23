"use client";

import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

export type CertificateData = { student: string; score: string; grade: string };

const example: CertificateData = {
  student: "김민준",
  score: "714 / 900",
  grade: "S등급 · 인증 수여",
};

export default function CertificatePrintDialog() {
  const { student, score, grade } = useDialogData(example);
  const items = [
    { caption: "성명", label: student, className: "text-on-surface" },
    { caption: "종합 점수", label: score, className: "text-primary tabular-nums" },
    { caption: "등급", label: grade, className: "text-success" },
  ];

  return (
    <DialogFrame
      labelledBy="cert-print-title"
      describedBy="cert-print-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="cert-print-title"
        title="인증서 인쇄"
        descriptionId="cert-print-desc"
        description="발급 기준과 포함 항목을 선택해 인증서를 인쇄합니다"
      />
      <div className="grid md:grid-cols-12 gap-gutter-md md:gap-gutter-lg items-stretch">
        <div className="md:col-span-5 rounded-md bg-surface-container-lowest border border-outline-variant/50 p-gutter-md flex flex-col justify-between gap-gutter-md">
          <div className="border border-primary/30 rounded-sm p-gutter-md flex flex-col items-center text-center gap-gutter-sm">
            <div className="w-8 h-8 rounded-full bg-serenity-soft text-on-serenity-soft flex items-center justify-center">
              <Icon name="workspace_premium" className="text-[18px]" />
            </div>
            <span className="font-label text-label-sm text-primary">제 2026-0142 호</span>
            <h2 className="font-title text-title-md text-on-surface">마이스터 역량 인증서</h2>
            <div className="w-full border-t border-outline-variant/30 pt-gutter-sm flex flex-col gap-gutter-xs text-left">
              {items.map((item) => (
                <div key={item.caption} className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {item.caption}
                  </span>
                  <span className={cn("font-label text-label-md", item.className)}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="w-full pt-gutter-sm border-t border-outline-variant/30 flex flex-col items-center gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                2026년 12월 23일
              </span>
              <span className="font-label text-label-md text-on-surface">
                부산소프트웨어마이스터고등학교장
              </span>
            </div>
          </div>
        </div>
        <div className="md:col-span-7 flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">발급 기준</span>
              <SegmentedControl
                label="발급 기준"
                items={[{ label: "당해 학년도" }, { label: "3년 누적" }]}
              />
            </div>
            <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                defaultChecked
                className="rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">영역별 점수 포함</span>
            </label>
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              인증 상태가 8 · 수여일 때만 공식 인증서가 발급됩니다.
            </p>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          취소
        </Button>
        <Button variant="primary" size="md" pill closesDialog className="gap-gutter-sm">
          <Icon name="print" className="text-[18px]" />
          인쇄
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}
