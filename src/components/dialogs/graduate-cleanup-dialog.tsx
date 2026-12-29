"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, fetchAllPages, todayKstIso } from "@/lib/api";
import type { Graduate } from "@/lib/api/endpoints/admin";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";

type PurgeResult = {
  expired_students?: number;
  deleted_files?: number;
};

/** 어떤 기준일로 확인한 결과인지 함께 둔다. 삭제는 이 기준일로만 한다. */
type CleanupPreview = {
  cutoff: string;
  /** 삭제 대상 수. 서버가 알려 주지 않으면 null이고 삭제할 수 없다. */
  count: number | null;
  graduates: Graduate[];
};

async function loadExpiredGraduates(cutoff: string): Promise<Graduate[]> {
  const { items } = await fetchAllPages(
    async (page, size) => {
      const res = await adminApi.graduates({ page, size });
      return {
        items: res.data ?? [],
        total: res.metadata?.total_elements as number | undefined,
      };
    },
    { key: (graduate) => graduate.student_id },
  );
  return items.filter((graduate) => graduate.retention_until.slice(0, 10) <= cutoff);
}

export default function GraduateCleanupDialog() {
  const begin = useLatestRequest();
  const [cutoffDate, setCutoffDate] = useState(() => todayKstIso());
  const [preview, setPreview] = useState<CleanupPreview | null>(null);
  const [purged, setPurged] = useState<PurgeResult | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(
    async (cutoff: string) => {
      const isCurrent = begin();
      setIsChecking(true);
      setError(null);
      try {
        const [graduates, dryRun] = await Promise.all([
          loadExpiredGraduates(cutoff),
          adminApi.graduatesPurge({ dry_run: true, cutoff_date: cutoff }) as Promise<PurgeResult>,
        ]);
        if (isCurrent()) {
          setPreview({ cutoff, count: dryRun.expired_students ?? null, graduates });
        }
      } catch (err) {
        if (!isCurrent()) return;
        setError(err instanceof ApiError ? err.message : "삭제 대상을 확인하지 못했습니다.");
      } finally {
        if (isCurrent()) setIsChecking(false);
      }
    },
    [begin],
  );

  useEffect(() => {
    void Promise.resolve().then(() => check(todayKstIso()));
  }, [check]);

  /** 기준일이 바뀌면 확인한 결과와 진행 중인 확인을 모두 버린다. 보지 않은 대상을 지우면 안 된다. */
  function changeCutoff(next: string) {
    begin();
    setCutoffDate(next);
    setIsChecking(false);
    setPreview(null);
    setConfirmed(false);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || !preview || !confirmed) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = (await adminApi.graduatesPurge({
        dry_run: false,
        cutoff_date: preview.cutoff,
      })) as PurgeResult;
      setPurged(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "졸업생 정보를 삭제하지 못했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="grad-cleanup-title"
      describedBy="grad-cleanup-desc"
      role="alertdialog"
      busy={isSubmitting}
      className="max-w-[580px]"
    >
      <DialogHeader
        titleId="grad-cleanup-title"
        title={purged ? "영구 삭제했습니다" : "졸업생 보관·정리"}
        descriptionId="grad-cleanup-desc"
        description={
          purged
            ? "보관 기한이 지난 졸업생의 정보와 첨부파일을 지웠습니다"
            : "보관 기한이 지난 졸업생의 정보와 증빙 자료를 영구 삭제합니다"
        }
        icon={purged ? "check_circle" : "warning"}
        tone={purged ? "success" : "error"}
      />
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
        >
          <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}

      {purged ? (
        <>
          <p role="status" className="font-body text-body-md text-on-surface tabular-nums">
            {[
              purged.expired_students !== undefined ? `졸업생 ${purged.expired_students}명` : null,
              purged.deleted_files !== undefined ? `첨부파일 ${purged.deleted_files}개` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "삭제한 개수는 감사 로그에서 확인하세요."}
          </p>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </>
      ) : (
        <form
          aria-busy={isChecking || isSubmitting}
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-gutter-md"
        >
          <fieldset disabled={isSubmitting} className="contents">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="grad-cutoff" className="font-label text-label-md text-on-surface">
                보관 만료 기준일 (오늘까지)
              </label>
              <input
                id="grad-cutoff"
                type="date"
                required
                max={todayKstIso()}
                value={cutoffDate}
                onChange={(e) => changeCutoff(e.target.value)}
                className="w-full min-h-11 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {isChecking ? (
              <p
                role="status"
                className="rounded-md bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant"
              >
                삭제 대상을 확인하는 중...
              </p>
            ) : !preview ? (
              <Button
                variant="secondary"
                size="compact"
                disabled={!cutoffDate || cutoffDate > todayKstIso()}
                onClick={() => void check(cutoffDate)}
              >
                삭제 대상 확인
              </Button>
            ) : (
              <>
                <p className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm font-title text-title-md text-on-surface tabular-nums">
                  {preview.count === null
                    ? "삭제 대상 수를 확인하지 못해 삭제할 수 없습니다."
                    : preview.count === 0
                      ? `${preview.cutoff}까지 보관 기한이 끝난 졸업생이 없습니다.`
                      : `${preview.cutoff}까지 보관 기한이 끝난 졸업생 ${preview.count}명`}
                </p>
                {preview.graduates.length > 0 ? (
                  <ul className="rounded-md bg-surface-container-lowest border border-outline-variant/40 divide-y divide-outline-variant/30 max-h-48 overflow-y-auto">
                    {preview.graduates.map((graduate) => (
                      <li
                        key={graduate.student_id}
                        className="px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-x-gutter-md font-label text-label-md text-on-surface-variant tabular-nums"
                      >
                        <span className="text-label-lg text-on-surface">{graduate.name}</span>
                        {graduate.graduated_at ? `졸업 ${graduate.graduated_at.slice(0, 10)} · ` : ""}
                        보관 만료 {graduate.retention_until.slice(0, 10)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {preview.count !== null && preview.count !== preview.graduates.length ? (
                  <p role="alert" className="font-body text-body-sm text-error text-pretty">
                    삭제 대상은 {preview.count}명인데 명단에는 {preview.graduates.length}명이 보입니다.
                    확인한 뒤 진행하세요.
                  </p>
                ) : null}
                {preview.count ? (
                  <label className="rounded-md bg-error-container/60 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                      className="mt-1 rounded-xs border-outline-variant text-error focus:ring-error"
                    />
                    <span className="font-body text-body-md text-on-surface text-pretty">
                      {preview.cutoff}까지 보관 기한이 끝난 졸업생 {preview.count}명의 정보와 첨부파일을
                      영구 삭제하며, 되돌릴 수 없음을 확인했습니다.
                    </span>
                  </label>
                ) : null}
              </>
            )}
          </fieldset>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              type="submit"
              disabled={!preview?.count || !confirmed || isSubmitting}
              className="gap-gutter-sm"
            >
              <Icon name="delete_forever" className="text-[18px]" />
              {isSubmitting ? "삭제 중..." : "영구 삭제"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogFrame>
  );
}
