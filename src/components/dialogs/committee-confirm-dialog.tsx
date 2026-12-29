"use client";

import { useState } from "react";
import { formatScore } from "@/lib/certification";
import { ErrorNotice } from "@/components/ui/error-notice";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { SubmissionAttachments } from "@/app/teacher/evidence/submission-attachments";
import { checkScore, SCORE_LIMIT, useMaxScores } from "@/app/teacher/evidence/scores";
import {
  isPending,
  loadSubmissions,
  submissionTitle,
  type SubmissionItem,
} from "@/app/teacher/evidence/submissions";
import { Field, fieldClass, FormError } from "@/app/teacher/form-parts";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  ApiError,
  isOptimisticLockConflict,
  parseNormalizedNumber,
  submissionsApi,
  useAcademicYear,
} from "@/lib/api";
import { notifyDataChanged } from "@/lib/data-events";

export type CommitteeConfirmData = {
  /** 심사 화면에서 고른 증빙. 비어 있으면 대상 전체를 보이고 아무것도 고르지 않은 채로 연다. */
  submissionIds: number[];
  /** 처리를 마쳤을 때 연 화면에 알릴 말을 넘긴다. */
  onDone: (message: string) => void;
};

type Stage = "confirm" | "committee";

/** 확정 대상은 제출된 뒤 아직 심사하지 않은 증빙, 심의 대상은 교사 확인까지 끝난 증빙이다. */
async function loadTargets(year: number, stage: Stage) {
  const { items, truncated } = await loadSubmissions({
    year,
    approval_stage: stage === "confirm" ? "SUBMITTED" : "TEACHER_CONFIRMED",
  });
  return {
    items: items.filter((row) =>
      stage === "confirm" ? isPending(row.status_code) : row.status_code === 3,
    ),
    truncated,
  };
}

export default function CommitteeConfirmDialog() {
  const data = useDialogData<CommitteeConfirmData | null>(null);
  return data ? <ConfirmDialog {...data} /> : null;
}

function ConfirmDialog({ submissionIds, onDone }: CommitteeConfirmData) {
  const { close } = useDialog();
  const { year } = useAcademicYear();
  const maxScores = useMaxScores();

  const [stage, setStage] = useState<Stage>("confirm");
  const [selectedIds, setSelectedIds] = useState<number[]>(submissionIds);
  /** 입력한 점수. 없으면 이미 매겨진 점수를 쓰고, 그것도 없으면 비워 둔다. */
  const [scores, setScores] = useState<Record<number, string>>({});
  /** 내용을 펼쳐 놓은 증빙 */
  const [openId, setOpenId] = useState<number | null>(null);
  const [passed, setPassed] = useState(true);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targets = useKeyedLoad(`committee:${year}:${stage}`, () => loadTargets(year, stage));
  const allRows = targets.data?.items ?? [];
  const rows =
    stage === "confirm" && submissionIds.length > 0
      ? allRows.filter((row) => submissionIds.includes(row.submission_id))
      : allRows;
  const selectedRows = rows.filter((row) => selectedIds.includes(row.submission_id));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;

  const scoreOf = (row: SubmissionItem) =>
    scores[row.submission_id] ?? (row.granted_score === null ? "" : String(row.granted_score));

  function toggle(id: number) {
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  }

  function toggleAll() {
    const rowIds = rows.map((row) => row.submission_id);
    setSelectedIds((ids) => [
      ...ids.filter((id) => !rowIds.includes(id)),
      ...(allSelected ? [] : rowIds),
    ]);
  }

  /** 처리된 건수를 돌려준다. 서버가 알려 주지 않으면 보낸 건수로 본다. */
  async function save(): Promise<number> {
    if (stage === "confirm") {
      const res = await submissionsApi.batchConfirm({
        entries: selectedRows.map((row) => ({
          submission_id: row.submission_id,
          score: parseNormalizedNumber(scoreOf(row)),
          version: row.version,
        })),
        comment: comment.trim() || null,
      });
      return res.confirmed_count ?? selectedRows.length;
    }
    const res = await submissionsApi.committeeDeliberate({
      submission_ids: selectedRows.map((row) => row.submission_id),
      resolution: passed ? "PASSED" : "REJECTED",
      meeting_minutes: comment.trim() || null,
    });
    return res.deliberated_count ?? selectedRows.length;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmitting || selectedRows.length === 0) return;
    if (stage === "confirm") {
      for (const row of selectedRows) {
        const problem = checkScore(scoreOf(row), maxScores.ofName(row.area_name, row.item_name));
        if (problem) {
          setError(`${row.student_name} · ${submissionTitle(row)}: ${problem}`);
          return;
        }
      }
    } else {
      const names = [...new Set(selectedRows.map((row) => row.student_name))];
      const target = `${names.slice(0, 3).join(", ")}${names.length > 3 ? ` 외 ${names.length - 3}명` : ""}의 실적 ${selectedRows.length}건`;
      if (
        !window.confirm(
          passed
            ? `${target}을 가결로 확정할까요?`
            : `${target}을 부결할까요? 반려로 바뀌고 점수가 0점이 됩니다.`,
        )
      ) {
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const saved = await save();
      notifyDataChanged("submissions");
      if (saved < selectedRows.length) {
        setError(
          `${selectedRows.length}건 중 ${saved}건만 처리되었습니다. 아래에 남은 증빙을 확인해 주세요.`,
        );
        targets.reload();
        return;
      }
      onDone(
        stage === "confirm"
          ? `증빙 ${saved}건의 점수를 확정했습니다.`
          : `실적 ${saved}건을 ${passed ? "가결" : "부결"}로 확정했습니다.`,
      );
      close();
    } catch (err) {
      if (isOptimisticLockConflict(err)) {
        setError("그사이 다른 사람이 바꾼 증빙이 있습니다. 목록을 다시 불러왔으니 확인해 주세요.");
        targets.reload();
      } else {
        setError(err instanceof ApiError ? err.message : "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="committee-dialog-title"
      describedBy="committee-dialog-desc"
      busy={isSubmitting}
      className="max-w-[680px]"
    >
      <DialogHeader
        titleId="committee-dialog-title"
        title={stage === "confirm" ? "증빙 일괄 확정" : "인증위원회 심의"}
        descriptionId="committee-dialog-desc"
        description={
          stage === "confirm"
            ? `${year}학년도에 제출된 증빙 여러 건의 점수를 한 번에 확정합니다. 권한을 받은 교사만 할 수 있습니다.`
            : `${year}학년도에 교사 확인까지 끝난 실적에 심의 결과를 남깁니다. 권한을 받은 교사만 할 수 있습니다.`
        }
      />
      <form
        aria-busy={isSubmitting}
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? <FormError message={error} /> : null}
        {targets.error ? <ErrorNotice onRetry={targets.reload}>{targets.error}</ErrorNotice> : null}
        <fieldset disabled={isSubmitting} className="contents">
          <SegmentedControl
            label="할 일"
            size="lg"
            items={[{ label: "일괄 확정" }, { label: "위원회 심의" }]}
            onChange={(index) => {
              setStage(index === 0 ? "confirm" : "committee");
              setError(null);
            }}
          />

          <div className="rounded-md border border-outline-variant/40 bg-surface-container-lowest">
            {targets.isLoading ? (
              <p role="status" className="p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
                대상 목록을 불러오는 중...
              </p>
            ) : rows.length === 0 ? (
              <p className="p-gutter-md text-center font-body text-body-sm text-on-surface-variant">
                {targets.error
                  ? "목록을 불러오면 여기에 나타납니다."
                  : stage === "confirm"
                    ? "확정할 증빙이 없습니다."
                    : "심의할 실적이 없습니다. 교사 확인이 끝난 실적이 생기면 나타납니다."}
              </p>
            ) : (
              <>
                <label className="flex items-center gap-gutter-sm px-gutter-md min-h-11 border-b border-outline-variant/40 font-label text-label-md text-on-surface tabular-nums cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                  />
                  전체 선택 ({selectedRows.length} / {rows.length}건)
                </label>
                <ul className="max-h-[max(16rem,45dvh)] overflow-y-auto divide-y divide-outline-variant/30">
                  {rows.map((row) => {
                    const max = maxScores.ofName(row.area_name, row.item_name);
                    const label = `${row.student_name} ${submissionTitle(row)}`;
                    const checked = selectedIds.includes(row.submission_id);
                    return (
                      <li
                        key={row.submission_id}
                        className="flex flex-wrap items-center gap-x-gutter-sm px-gutter-md py-gutter-xs"
                      >
                        <label className="flex-1 min-w-0 max-md:basis-full flex items-center gap-gutter-sm min-h-10 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(row.submission_id)}
                            className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                          />
                          <span className="min-w-0 flex flex-col">
                            <span className="font-body text-body-md text-on-surface truncate">
                              {row.student_name} · {submissionTitle(row)}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant truncate tabular-nums">
                              {row.area_name} · {row.item_name ?? "항목 미지정"}
                              {stage === "confirm" && max !== null ? ` · 최대 ${max}점` : ""}
                            </span>
                          </span>
                        </label>
                        <Button
                          variant="text"
                          size="compact"
                          label="md"
                          aria-expanded={openId === row.submission_id}
                          aria-label={`${openId === row.submission_id ? "내용 닫기" : "내용 보기"}, ${label}`}
                          onClick={() =>
                            setOpenId((id) => (id === row.submission_id ? null : row.submission_id))
                          }
                          className="shrink-0 px-gutter-sm max-md:ml-auto"
                        >
                          {openId === row.submission_id ? "내용 닫기" : "내용 보기"}
                        </Button>
                        {stage === "confirm" ? (
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            max={max ?? SCORE_LIMIT}
                            step="0.01"
                            required={checked}
                            placeholder="점수"
                            value={scoreOf(row)}
                            onChange={(event) => {
                              const { value } = event.target;
                              setScores((prev) => ({ ...prev, [row.submission_id]: value }));
                              if (value && !checked) toggle(row.submission_id);
                            }}
                            aria-label={`${label} 확정 점수`}
                            className="w-20 min-h-10 max-lg:min-h-11 shrink-0 px-gutter-sm rounded-sm border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-right tabular-nums"
                          />
                        ) : (
                          <span className="font-title text-title-md text-on-surface tabular-nums shrink-0">
                            {formatScore(row.granted_score)}
                          </span>
                        )}
                        {openId === row.submission_id ? <SubmissionContent row={row} /> : null}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
          {stage === "confirm" && targets.data && !error && rows.length < submissionIds.length ? (
            <p role="note" className="font-body text-body-sm text-on-surface-variant tabular-nums">
              고른 {submissionIds.length}건 가운데 지금 확정할 수 있는 {rows.length}건만 보입니다.
            </p>
          ) : null}
          {targets.data?.truncated ? (
            <p role="note" className="font-body text-body-sm text-on-surface-variant">
              대상이 너무 많아 일부만 불러왔습니다. 처리한 뒤 다시 열면 남은 대상이 나타납니다.
            </p>
          ) : null}

          {stage === "committee" ? (
            <fieldset className="flex flex-col gap-gutter-xs">
              <legend className="font-label text-label-md text-on-surface mb-1">심의 결과</legend>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <RadioCard
                  name="resolution"
                  value="PASSED"
                  label="가결"
                  checked={passed}
                  onChange={() => setPassed(true)}
                />
                <RadioCard
                  name="resolution"
                  value="REJECTED"
                  label="부결"
                  checked={!passed}
                  onChange={() => setPassed(false)}
                />
              </div>
              {passed ? null : (
                <p className="font-body text-body-sm text-error">
                  부결하면 반려로 바뀌고 점수가 0점이 됩니다.
                </p>
              )}
            </fieldset>
          ) : null}

          <Field
            label={stage === "confirm" ? "확정 의견 (선택)" : "회의록 요약 (선택)"}
            htmlFor="committee-comment"
          >
            <input
              id="committee-comment"
              type="text"
              maxLength={stage === "confirm" ? 2000 : 10000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              className={fieldClass}
            />
          </Field>
        </fieldset>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button
            size="md"
            pill
            type="submit"
            disabled={selectedRows.length === 0 || isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="gavel" className="text-[18px]" />
            {isSubmitting
              ? "저장 중..."
              : selectedRows.length === 0
                ? "대상을 골라 주세요"
                : stage === "confirm"
                  ? `${selectedRows.length}건 점수 확정`
                  : `${selectedRows.length}건 ${passed ? "가결" : "부결"} 확정`}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}

/** 점수를 확정하기 전에 확인할 학생의 설명과 첨부파일 */
function SubmissionContent({ row }: { row: SubmissionItem }) {
  const { data, error, isLoading, reload } = useKeyedLoad(
    `submission:${row.submission_id}:${row.version}`,
    () => submissionsApi.detail(row.submission_id),
  );

  return (
    <div className="basis-full my-gutter-xs p-gutter-md rounded-md bg-surface-container-low flex flex-col gap-gutter-sm">
      {error ? <ErrorNotice onRetry={reload}>{error}</ErrorNotice> : null}
      {isLoading ? (
        <p role="status" className="font-body text-body-sm text-on-surface-variant">
          설명과 첨부파일을 불러오는 중...
        </p>
      ) : null}
      {data ? (
        <>
          <section className="flex flex-col gap-gutter-xs">
            <h3 className="font-label text-label-md text-on-surface-variant">학생이 적은 설명</h3>
            <p className="font-body text-body-md text-on-surface whitespace-pre-wrap break-words">
              {data.description || "적은 설명이 없습니다."}
            </p>
          </section>
          <SubmissionAttachments detail={data} />
        </>
      ) : null}
    </div>
  );
}
