"use client";

import { useState } from "react";
import type { AppealReviewData } from "@/components/dialogs/appeal-review-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import type { EvidenceReviewData } from "@/components/dialogs/evidence-review-dialog";
import { SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import {
  pendingStatuses,
  statusTones,
  type Submission,
  type SubmissionStatus,
} from "./submissions";

const decisions: Array<{ value: string; label: string; status: SubmissionStatus }> = [
  { value: "approve", label: "승인", status: "인정완료" },
  { value: "reject", label: "반려", status: "반려" },
  { value: "resubmit", label: "재제출 요청", status: "재제출요청" },
];

function findDecision(value: unknown) {
  return decisions.find((decision) => decision.value === value) ?? decisions[0];
}

type ReviewPanelProps = {
  submission: Submission;
  onDecide: (status: SubmissionStatus, score?: number) => void;
  /** 목록에 하나뿐이면 넘기지 않는다 */
  onNext?: () => void;
  ref?: React.Ref<HTMLElement>;
};

/** 고른 증빙을 미리보고 점수와 판정을 정하는 패널 */
export function ReviewPanel({ submission, onDecide, onNext, ref }: ReviewPanelProps) {
  const { student, title, status, file, suggested, score: givenScore, aiNote, appeal } = submission;
  const [decision, setDecision] = useState(decisions[0]);
  const [score, setScore] = useState(String(suggested));
  const [draftVisible, setDraftVisible] = useState(true);
  const { open } = useDialog();
  const pending = pendingStatuses.includes(status);

  function openPreview() {
    const data: EvidenceReviewData = {
      student,
      title,
      area: submission.area,
      suggested,
      file,
      aiNote,
    };
    open("evidence-review", {
      data,
      onSubmit: (form) =>
        onDecide(findDecision(form.get("decision")).status, Number(form.get("score"))),
    });
  }

  function openAppeal() {
    if (!appeal) return;
    const data: AppealReviewData = {
      student,
      title,
      area: `${submission.area} / ${submission.item}`,
      score: givenScore ?? 0,
      suggested,
      ...appeal,
    };
    open("appeal-review", {
      data,
      onSubmit: (form) => onDecide("인정완료", Number(form.get("confirmedScore"))),
    });
  }

  return (
    <SidePanel ref={ref} label="증빙 심사 상세 패널" className="lg:w-[380px]">
      <form
        id="review-form"
        className="flex flex-col gap-gutter-md lg:gap-gutter-lg"
        onSubmit={(event) => {
          event.preventDefault();
          onDecide(decision.status, Number(score));
        }}
      >
        <div className="flex items-start justify-between gap-gutter-sm pb-gutter-xs lg:pb-gutter-md border-b border-outline-variant/40">
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <span className="font-label text-label-md text-primary lg:text-on-surface-variant">
              증빙 심사
            </span>
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface text-balance">
              {student}의 {title}
            </h2>
          </div>
          <Badge
            tone={statusTones[status]}
            className="shrink-0 whitespace-nowrap mt-1 max-lg:hidden"
          >
            {status}
          </Badge>
        </div>
        <div className="rounded-sm lg:rounded-lg bg-surface-container-low p-gutter-sm lg:p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <Icon name="description" className="text-[18px]" />
              </div>
              <div className="min-w-0">
                <div className="font-body text-body-md lg:font-title lg:text-title-md text-on-surface truncate">
                  {file.name}
                </div>
                <div className="font-label text-label-md text-on-surface-variant tabular-nums max-lg:hidden">
                  {file.size} · 미리보기
                </div>
              </div>
            </div>
            {pending ? (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={openPreview}
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                크게 보기
              </button>
            ) : null}
          </div>
          <div className="h-28 rounded-md bg-surface-container-lowest border border-outline-variant/40 flex flex-col items-center justify-center gap-gutter-xs text-on-surface-variant max-lg:hidden">
            <Icon name="picture_as_pdf" className="text-[28px] text-primary" />
            <span className="font-label text-label-md">{title} 문서 미리보기</span>
          </div>
        </div>
        {pending ? (
          <>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="review-score"
                className="font-label text-label-md text-on-surface-variant lg:text-on-surface"
              >
                인정 점수 (권장 {suggested})
              </label>
              <div className="flex items-center gap-gutter-sm">
                <input
                  id="review-score"
                  type="number"
                  min={0}
                  required={decision.value === "approve"}
                  value={score}
                  onChange={(event) => setScore(event.target.value)}
                  className="max-lg:flex-1 min-w-0 lg:w-28 px-gutter-sm lg:px-gutter-md py-gutter-sm min-h-10 rounded-sm lg:rounded-md border border-outline-variant lg:border-0 bg-surface-container-lowest lg:bg-surface-container-low font-body lg:font-title text-body-md lg:text-title-md text-on-surface tabular-nums focus:outline-hidden focus:ring-2 focus:ring-primary/40"
                />
                <Button
                  variant="tonal"
                  size="compact"
                  label="md"
                  aria-expanded={draftVisible}
                  aria-controls="ai-draft"
                  onClick={() => setDraftVisible((visible) => !visible)}
                  className="lg:flex-1 gap-gutter-xs max-lg:rounded-sm max-lg:px-gutter-sm max-lg:bg-secondary-container max-lg:text-on-secondary-container"
                >
                  <Icon name="smart_toy" className="text-[16px]" />
                  {draftVisible ? "AI 초안 접기" : "AI 초안 보기"}
                </Button>
              </div>
            </div>
            <div
              id="ai-draft"
              role="note"
              hidden={!draftVisible}
              className="rounded-sm lg:rounded-lg bg-primary-soft lg:bg-info-container/60 text-on-primary-soft lg:text-on-info-container p-gutter-sm lg:p-gutter-md flex items-start gap-gutter-sm"
            >
              <Icon
                name="smart_toy"
                className="text-[18px] text-primary lg:text-info mt-0.5 shrink-0"
              />
              <p className="font-body text-body-sm text-pretty tabular-nums">
                AI 심사 초안 · {aiNote}
              </p>
            </div>
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface-variant lg:text-on-surface max-lg:mb-gutter-xs">
                심사 판정
              </legend>
              <div className="grid grid-cols-3 gap-gutter-xs">
                {decisions.map((item) => (
                  <RadioCard
                    key={item.value}
                    name="panel-decision"
                    value={item.value}
                    label={item.label}
                    size="sm"
                    checked={item === decision}
                    onChange={() => setDecision(item)}
                    className="max-lg:rounded-sm max-lg:bg-surface-container-lowest max-lg:has-checked:bg-primary-soft max-lg:has-checked:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary max-lg:[&>input]:sr-only"
                  />
                ))}
              </div>
            </fieldset>
          </>
        ) : (
          <dl className="grid grid-cols-2 gap-gutter-sm rounded-md lg:rounded-lg bg-surface-container-low p-gutter-md">
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">
                {appeal ? "현재 인정 점수" : "인정 점수"}
              </dt>
              <dd className="font-title text-title-md text-on-surface tabular-nums">
                {givenScore === undefined ? "—" : `${givenScore}점`}
              </dd>
            </div>
            <div>
              <dt className="font-label text-label-md text-on-surface-variant">권장 점수</dt>
              <dd className="font-title text-title-md text-primary tabular-nums">{suggested}점</dd>
            </div>
          </dl>
        )}
        {status === "이의신청" && appeal ? (
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-md text-on-surface-variant lg:text-on-surface">
              학생 이의 사유 · {appeal.receivedAt} 접수
            </h3>
            <p className="font-body text-body-md text-on-surface text-pretty">{appeal.reason}</p>
          </div>
        ) : null}
      </form>
      <div className="flex items-center gap-gutter-sm lg:pt-gutter-md lg:border-t border-outline-variant/40">
        {onNext ? (
          <Button variant="secondary" size="compact" onClick={onNext} className="max-lg:hidden">
            다음 증빙
          </Button>
        ) : null}
        {pending ? (
          <Button
            type="submit"
            form="review-form"
            size="compact"
            className="flex-1 gap-gutter-xs max-lg:min-h-11 max-lg:rounded-sm"
          >
            <Icon name="check" className="text-[18px] max-lg:hidden" />
            <span className="lg:hidden">심사 저장</span>
            <span className="tabular-nums max-lg:hidden">
              {decision.value === "approve" ? `${score || 0}점 승인` : decision.label}
            </span>
          </Button>
        ) : null}
        {status === "이의신청" ? (
          <Button
            size="compact"
            aria-haspopup="dialog"
            onClick={openAppeal}
            className="flex-1 gap-gutter-xs max-lg:min-h-11 max-lg:rounded-sm"
          >
            <Icon name="gavel" className="text-[18px]" />
            이의신청 심사
          </Button>
        ) : null}
      </div>
    </SidePanel>
  );
}
