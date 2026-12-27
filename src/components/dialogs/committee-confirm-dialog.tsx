"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  apiPost,
  isOptimisticLockConflict,
  submissionsApi,
  useAcademicYear,
} from "@/lib/api";
import type { SubmissionListRow } from "@/lib/api/endpoints/submissions";

export type CommitteeConfirmData = {
  initialStage?: 2 | 3;
  preselected?: Array<{
    submission_id: number;
    score: number;
    version: number;
    student_name?: string;
    detail?: string | null;
  }>;
  onSaved?: () => void | Promise<void>;
};

type BatchRow = {
  submission_id: number;
  student_name: string;
  title: string;
  score: string;
  version: number;
  selected: boolean;
};

export default function CommitteeConfirmDialog() {
  const data = useDialogData<CommitteeConfirmData>({});
  const { close } = useDialog();
  const { year } = useAcademicYear();

  const [stage, setStage] = useState<2 | 3>(data.initialStage ?? 2);
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolution, setResolution] = useState<"PASSED" | "REJECTED">("PASSED");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      setResultMessage(null);
      try {
        if (stage === 2) {
          // 2단계 일괄 확정 대상: status_code 1(제출완료), 2(검토중) / approval_stage=SUBMITTED
          const res = await submissionsApi.list({
            year,
            approval_stage: "SUBMITTED",
            page: 1,
            size: 100,
          });
          const list = Array.isArray(res.data) ? res.data : [];
          const filtered = list.filter((row: SubmissionListRow) => row.status_code === 1 || row.status_code === 2);
          if (!active) return;
          setRows(
            filtered.map((row) => ({
              submission_id: row.submission_id,
              student_name: row.student_name,
              title: row.detail ?? row.item_name ?? `#${row.submission_id}`,
              score: String(row.granted_score ?? 0),
              version: row.version,
              selected:
                data.preselected && data.preselected.length > 0
                  ? data.preselected.some((p) => p.submission_id === row.submission_id)
                  : true,
            })),
          );
        } else {
          // 3단계 인증위 심의 대상: status_code 3 / approval_stage=TEACHER_CONFIRMED
          const res = await submissionsApi.list({
            year,
            approval_stage: "TEACHER_CONFIRMED",
            page: 1,
            size: 100,
          });
          const list = Array.isArray(res.data) ? res.data : [];
          const filtered = list.filter((row: SubmissionListRow) => row.status_code === 3);
          if (!active) return;
          setRows(
            filtered.map((row) => ({
              submission_id: row.submission_id,
              student_name: row.student_name,
              title: row.detail ?? row.item_name ?? `#${row.submission_id}`,
              score: String(row.granted_score ?? 0),
              version: row.version,
              selected: true,
            })),
          );
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "대상 목록을 불러오지 못했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [stage, year, data.preselected]);

  const selectedRows = rows.filter((row) => row.selected);

  function toggleRow(submissionId: number) {
    setRows((prev) =>
      prev.map((row) =>
        row.submission_id === submissionId ? { ...row, selected: !row.selected } : row,
      ),
    );
  }

  function updateScore(submissionId: number, value: string) {
    setRows((prev) =>
      prev.map((row) => (row.submission_id === submissionId ? { ...row, score: value } : row)),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (selectedRows.length === 0) {
      setError("처리할 실적을 1건 이상 선택하세요.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setResultMessage(null);
    try {
      if (stage === 2) {
        // BE SUB-14 BatchConfirm: { entries: [{ submission_id, score, version }], comment? }
        const entries = selectedRows.map((row) => ({
          submission_id: row.submission_id,
          score: Number(row.score),
          version: row.version,
        }));
        if (entries.some((entry) => !Number.isFinite(entry.score) || entry.score < 0 || entry.score > 999.99)) {
          setError("모든 선택 항목의 점수는 0 ~ 999.99 범위여야 합니다.");
          setIsSubmitting(false);
          return;
        }
        const res = await apiPost<{ confirmed_count: number; stage: string }>(
          "/submissions/batch-confirm",
          {
            entries,
            comment: comment.trim() || null,
          },
        );
        setResultMessage(`2단계 일괄 확정 완료 (${res.confirmed_count}건)`);
      } else {
        // BE SUB-15 CommitteeRequest: { submission_ids, resolution: "PASSED"|"REJECTED", meeting_minutes? }
        const res = await apiPost<{ deliberated_count: number; stage: string }>(
          "/submissions/committee-deliberate",
          {
            submission_ids: selectedRows.map((row) => row.submission_id),
            resolution,
            meeting_minutes: comment.trim() || null,
          },
        );
        setResultMessage(
          `인증위원회 심의 확정 완료 (${res.deliberated_count}건 · ${resolution === "PASSED" ? "가결" : "부결"})`,
        );
      }
      await data.onSaved?.();
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("일부 실적의 상태 또는 버전이 변경되었습니다. 다시 불러온 뒤 시도해 주세요.");
      } else {
        setError(err instanceof Error ? err.message : "일괄 처리 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="committee-dialog-title"
      describedBy="committee-dialog-desc"
      className="max-w-[680px]"
    >
      <DialogHeader
        titleId="committee-dialog-title"
        title={stage === 2 ? "2단계 확인평가 일괄 확정" : "3단계 인증위원회 심의 확정"}
        descriptionId="committee-dialog-desc"
        description={
          stage === 2
            ? "BATCH_CONFIRM 위임 권한자가 제출 실적을 일괄 확정합니다 (SUB-14)"
            : "COMMITTEE_DELIBERATE 위임 권한자가 확인평가 완료 실적을 심의합니다 (SUB-15)"
        }
      />
      <form aria-busy={isSubmitting} onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        {resultMessage ? (
          <div
            role="status"
            className="px-gutter-md py-gutter-sm rounded-md bg-success-container text-on-success-container font-body text-body-sm"
          >
            {resultMessage}
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="contents">
          <SegmentedControl
            label="심의 단계 선택"
            defaultIndex={stage === 2 ? 0 : 1}
            size="lg"
            items={[{ label: "2단계 일괄 확정" }, { label: "3단계 인증위 심의" }]}
            onChange={(index) => setStage(index === 0 ? 2 : 3)}
          />

          <section
            aria-label="대상 실적 요약"
            className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md grid grid-cols-3 gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">선택한 실적</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {selectedRows.length} / {rows.length}건
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">대상 학년도</span>
              <span className="font-title text-title-md text-on-surface tabular-nums">
                {year}학년도
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs items-start">
              <span className="font-label text-label-md text-on-surface-variant">대상 단계</span>
              <Badge tone={stage === 2 ? "info" : "success"} className="whitespace-nowrap">
                {stage === 2 ? "SUBMITTED → 3" : "TEACHER_CONFIRMED → 7"}
              </Badge>
            </div>
          </section>

          <div className="max-h-56 overflow-y-auto rounded-md border border-outline-variant/40 bg-surface-container-lowest">
            {loading ? (
              <p className="p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
                대상 목록을 불러오는 중...
              </p>
            ) : rows.length === 0 ? (
              <p className="p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
                {stage === 2
                  ? "일괄 확정할 제출완료/검토중 실적이 없습니다."
                  : "심의할 확인평가 완료 실적이 없습니다."}
              </p>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 bg-surface-container-low border-b border-outline-variant/40">
                  <tr>
                    <th scope="col" className="px-gutter-sm py-gutter-xs w-10">
                      <span className="sr-only">선택</span>
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant"
                    >
                      학생 / 실적
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-sm py-gutter-xs font-label text-label-md text-on-surface-variant text-right"
                    >
                      {stage === 2 ? "확정 점수" : "부여 점수"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {rows.map((row) => (
                    <tr key={row.submission_id}>
                      <td className="px-gutter-sm py-gutter-xs">
                        <input
                          type="checkbox"
                          checked={row.selected}
                          onChange={() => toggleRow(row.submission_id)}
                          aria-label={`${row.student_name} ${row.title} 선택`}
                          className="rounded border-outline-variant text-primary focus:ring-primary"
                        />
                      </td>
                      <td className="px-gutter-sm py-gutter-xs">
                        <div className="font-title text-title-sm text-on-surface truncate">
                          {row.student_name} · {row.title}
                        </div>
                        <div className="font-label text-label-sm text-on-surface-variant tabular-nums">
                          #{row.submission_id} · v{row.version}
                        </div>
                      </td>
                      <td className="px-gutter-sm py-gutter-xs text-right">
                        {stage === 2 ? (
                          <input
                            type="number"
                            min={0}
                            max={999.99}
                            step="0.01"
                            value={row.score}
                            onChange={(event) => updateScore(row.submission_id, event.target.value)}
                            aria-label={`${row.student_name} 확정 점수`}
                            className="w-20 px-gutter-xs py-1 rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-right tabular-nums"
                          />
                        ) : (
                          <span className="font-title text-title-sm text-on-surface tabular-nums">
                            {row.score}점
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {stage === 3 ? (
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심의 의결</legend>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <RadioCard
                  name="resolution"
                  value="PASSED"
                  label="가결 (PASSED)"
                  checked={resolution === "PASSED"}
                  onChange={() => setResolution("PASSED")}
                />
                <RadioCard
                  name="resolution"
                  value="REJECTED"
                  label="부결 (REJECTED)"
                  checked={resolution === "REJECTED"}
                  onChange={() => setResolution("REJECTED")}
                />
              </div>
            </fieldset>
          ) : null}

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="committee-comment" className="font-label text-label-md text-on-surface">
              {stage === 2 ? "일괄 확정 의견 (선택)" : "회의록 요약 (meeting_minutes, 선택)"}
            </label>
            <input
              id="committee-comment"
              name="comment"
              type="text"
              maxLength={stage === 2 ? 2000 : 10000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder={
                stage === 2
                  ? "예: 2학년 1학기 확인평가 일괄 확정"
                  : "예: 제1회 마이스터인증위원회 정기심의 원안 가결"
              }
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
            />
          </div>

          {stage === 3 ? (
            <div
              role="note"
              className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
            >
              <p className="font-body text-body-sm text-on-error-container text-pretty tabular-nums">
                가결하면 실적이 7 · 심의 완료로 바뀌며, 부결 시 4 · 반려(0점)로 전환됩니다. 다음
                단계는 학교장 수여(8)입니다.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="primary"
              size="md"
              pill
              type="submit"
              disabled={selectedRows.length === 0 || isSubmitting}
              className="gap-gutter-sm"
            >
              <Icon name="gavel" className="text-[18px]" />
              {isSubmitting
                ? "처리 중..."
                : stage === 2
                  ? `${selectedRows.length}건 일괄 확정`
                  : `${selectedRows.length}건 심의 확정`}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}
