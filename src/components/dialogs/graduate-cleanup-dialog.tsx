"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, todayKstIso } from "@/lib/api";
import type { Graduate } from "@/lib/api/endpoints/admin";

type PurgeResult = {
  dry_run?: boolean;
  expired_students?: number;
  deleted_files?: number;
};

export type GraduateCleanupDialogData = {
  onSaved?: () => void;
};

export default function GraduateCleanupDialog() {
  const data = useDialogData<GraduateCleanupDialogData>({});

  const [graduates, setGraduates] = useState<Graduate[]>([]);
  const [cutoffDate, setCutoffDate] = useState<string>(todayKstIso());
  const [preview, setPreview] = useState<PurgeResult | null>(null);
  const [result, setResult] = useState<PurgeResult | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPreview = useCallback(async (targetCutoff: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [gradRes, dryRunRes] = await Promise.all([
        adminApi.graduates({ page: 1, size: 10 }),
        adminApi.graduatesPurge({
          dry_run: true,
          cutoff_date: targetCutoff || null,
        }),
      ]);
      setGraduates(Array.isArray(gradRes.data) ? gradRes.data : []);
      setPreview(dryRunRes as PurgeResult);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "만료 대상 졸업생 목록을 조회하지 못했습니다.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadPreview(todayKstIso());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPreview]);

  async function handleExecute(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isExecuting || !confirmed) return;
    setIsExecuting(true);
    setError(null);
    try {
      const purgeRes = (await adminApi.graduatesPurge({
        dry_run: false,
        cutoff_date: cutoffDate || null,
      })) as PurgeResult;
      setResult(purgeRes);
      data.onSaved?.();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "만료 졸업생 영구 삭제 중 오류가 발생했습니다.",
      );
    } finally {
      setIsExecuting(false);
    }
  }

  const expiredCount = preview?.expired_students ?? 0;

  return (
    <DialogFrame
      labelledBy="grad-cleanup-title"
      describedBy="grad-cleanup-desc"
      role="alertdialog"
      className="max-w-[580px]"
    >
      <DialogHeader
        titleId="grad-cleanup-title"
        title={result ? "영구 파기 완료" : "졸업생 보관 만료 정리"}
        descriptionId="grad-cleanup-desc"
        description={
          result
            ? "보관 기한이 지난 졸업생 개인정보와 첨부파일이 영구 삭제되었습니다"
            : "보관 기한이 지난 졸업생 계정과 증빙 자료를 즉시 영구 삭제합니다"
        }
        icon={result ? "check_circle" : "warning"}
        tone={result ? "success" : "error"}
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

      {result ? (
        <div className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-2 gap-gutter-sm rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                영구 파기 학생
              </span>
              <span className="font-title text-title-lg text-on-surface tabular-nums">
                {result.expired_students ?? 0}명
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs pl-gutter-sm border-l border-outline-variant/40">
              <span className="font-label text-label-md text-on-surface-variant">
                삭제된 첨부파일
              </span>
              <span className="font-title text-title-lg text-on-surface tabular-nums">
                {result.deleted_files ?? 0}개
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="primary" size="md" pill closesDialog>
              확인
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <form
          aria-busy={isLoading || isExecuting}
          onSubmit={(e) => void handleExecute(e)}
          className="flex flex-col gap-gutter-md"
        >
          <div className="flex items-end gap-gutter-sm">
            <div className="flex-1 flex flex-col gap-gutter-xs">
              <label htmlFor="grad-cutoff" className="font-label text-label-md text-on-surface">
                만료 판정 기준일 (미래 날짜 불가)
              </label>
              <input
                id="grad-cutoff"
                type="date"
                max={todayKstIso()}
                value={cutoffDate}
                onChange={(e) => {
                  setCutoffDate(e.target.value);
                  setConfirmed(false);
                }}
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <Button
              variant="secondary"
              size="compact"
              onClick={() => void loadPreview(cutoffDate)}
              disabled={isLoading || isExecuting}
            >
              대상 재조회
            </Button>
          </div>
          <div className="rounded-md bg-primary-soft text-on-primary-soft px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
            <Icon name="inventory_2" className="text-[20px] text-primary shrink-0" />
            <span className="font-title text-title-md tabular-nums">
              {isLoading
                ? "파기 대상 시뮬레이션 중..."
                : `즉시 영구 삭제 대상 학생 ${expiredCount}명`}
            </span>
          </div>
          {graduates.length > 0 ? (
            <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 divide-y divide-outline-variant/30 max-h-48 overflow-y-auto">
              {graduates.map((grad) => (
                <div
                  key={grad.student_id}
                  className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-label text-label-lg text-on-surface truncate">
                      {grad.name} (#{grad.student_id})
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                      졸업 {grad.graduated_at ?? "—"} · 보관 만료 {grad.retention_until}
                    </span>
                  </div>
                  <Badge tone={grad.is_retention_expired ? "error" : "pending"} size="sm">
                    {grad.is_retention_expired ? "만료됨" : "보관중"}
                  </Badge>
                </div>
              ))}
            </div>
          ) : !isLoading ? (
            <p className="font-body text-body-sm text-on-surface-variant">
              조회된 졸업생 보관 목록이 없습니다.
            </p>
          ) : null}
          <div className="rounded-md bg-error-container/70 text-error px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              <strong>실행 시 즉시 영구 삭제</strong>되며 별도 유예 기간 없이 복구할 수 없습니다.
              (개인정보 및 증빙 파일 완전 파기, 감사 로그 자동 기록)
            </p>
          </div>
          <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="rounded border-outline-variant text-error focus:ring-error"
            />
            <span className="font-body text-body-md text-on-surface">
              즉시 영구 삭제되며 복구할 수 없음을 확인했습니다.
            </span>
          </label>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button
              variant="destructive"
              size="md"
              pill
              type="submit"
              disabled={!confirmed || isLoading || isExecuting || expiredCount === 0}
              className="gap-gutter-sm"
            >
              <Icon name="delete_forever" className="text-[18px]" />
              {isExecuting ? "영구 삭제 중..." : "즉시 영구 삭제"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogFrame>
  );
}
