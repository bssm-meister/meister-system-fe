"use client";

import { useEffect, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { apiGet, useAuth } from "@/lib/api";

export type CertificateData = {
  studentId?: number;
  student: string;
  score: string;
  grade: string;
};

type CertificateResponse = {
  certificate_no: string | null;
  student_name: string;
  grade: number;
  class_no: number;
  number: number;
  awarded_date: string | null;
  principal_name: string;
  scores: {
    job_basic: number;
    major_tech: number;
    personality: number;
    humanities: number;
    language: number;
    total: number;
  };
};

const fallback: CertificateData = {
  student: "학생",
  score: "—",
  grade: "—",
};

export default function CertificatePrintDialog() {
  const input = useDialogData<CertificateData>(fallback);
  const { user } = useAuth();
  const targetStudentId = input.studentId ?? user?.student_id ?? null;

  const [certType, setCertType] = useState<"yearly" | "graduation">("yearly");
  const [includeAreas, setIncludeAreas] = useState(true);
  const [cert, setCert] = useState<CertificateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!targetStudentId) return;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setError(null);
      setCert(null);
    });
    void apiGet<CertificateResponse>(`/students/${targetStudentId}/certificate`, {
      type: certType,
    })
      .then((res) => {
        if (active) setCert(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "인증서 데이터를 불러오지 못했습니다.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetStudentId, certType]);

  const areaItems = cert
    ? [
        { label: "직업기초능력", value: cert.scores.job_basic },
        { label: "전문기술역량", value: cert.scores.major_tech },
        { label: "인성/직업의식", value: cert.scores.personality },
        { label: "인문학적 소양", value: cert.scores.humanities },
        { label: "외국어 능력", value: cert.scores.language },
      ]
    : [];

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
        description="발급 기준과 포함 항목을 선택해 공식 인증서 인쇄용 데이터를 확인합니다"
      />
      <div className="grid md:grid-cols-12 gap-gutter-md md:gap-gutter-lg items-stretch">
        <div className="md:col-span-6 rounded-md bg-surface-container-lowest border border-outline-variant/50 p-gutter-md flex flex-col justify-between gap-gutter-md print:border-0">
          {loading ? (
            <div className="flex-1 min-h-48 flex items-center justify-center font-body text-body-sm text-on-surface-variant">
              인증서 정보를 불러오는 중...
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex-1 min-h-48 flex flex-col items-center justify-center gap-gutter-xs text-center p-gutter-md text-error"
            >
              <Icon name="info" className="text-[28px]" />
              <p className="font-body text-body-sm text-pretty">{error}</p>
            </div>
          ) : (
            <div className="border border-primary/30 rounded-sm p-gutter-md flex flex-col items-center text-center gap-gutter-sm">
              <div className="w-8 h-8 rounded-full bg-serenity-soft text-on-serenity-soft flex items-center justify-center">
                <Icon name="workspace_premium" className="text-[18px]" />
              </div>
              <span className="font-label text-label-sm text-primary tabular-nums">
                {cert?.certificate_no ?? "연간 평가 확인서"}
              </span>
              <h2 className="font-title text-title-md text-on-surface">
                {certType === "graduation" ? "마이스터 졸업 인증서" : "마이스터 연간 평가서"}
              </h2>
              <div className="w-full border-t border-outline-variant/30 pt-gutter-sm flex flex-col gap-gutter-xs text-left">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">성명</span>
                  <span className="font-label text-label-md text-on-surface">
                    {cert?.student_name ?? input.student}
                    {cert ? ` (${cert.grade}-${cert.class_no} ${cert.number}번)` : ""}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">총점</span>
                  <span className="font-label text-label-md text-primary tabular-nums">
                    {cert ? `${cert.scores.total}점` : input.score}
                  </span>
                </div>
                {includeAreas && areaItems.length > 0 ? (
                  <div className="mt-1 pt-1 border-t border-outline-variant/20 flex flex-col gap-1">
                    {areaItems.map((area) => (
                      <div key={area.label} className="flex items-center justify-between">
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {area.label}
                        </span>
                        <span className="font-label text-label-sm text-on-surface tabular-nums">
                          {area.value}점
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="w-full pt-gutter-sm border-t border-outline-variant/30 flex flex-col items-center gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                  {cert?.awarded_date ?? "발급 예정"}
                </span>
                <span className="font-label text-label-md text-on-surface">
                  {cert?.principal_name ?? "부산소프트웨어마이스터고등학교장"}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="md:col-span-6 flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface">발급 기준</span>
              <SegmentedControl
                label="발급 기준"
                defaultIndex={0}
                items={[{ label: "당해 학년도" }, { label: "졸업 공식 인증서" }]}
                onChange={(index) => setCertType(index === 0 ? "yearly" : "graduation")}
              />
            </div>
            <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={includeAreas}
                onChange={(event) => setIncludeAreas(event.target.checked)}
                className="rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span className="font-body text-body-md text-on-surface">영역별 점수 포함</span>
            </label>
          </div>
          <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
            <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-pretty">
              연간 평가서는 인증 기준 충족 시, 졸업 공식 인증서는 인증 상태가 8 · 수여일 때만
              발급됩니다.
            </p>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
        <Button
          variant="primary"
          size="md"
          pill
          disabled={!cert || loading}
          onClick={() => window.print()}
          className="gap-gutter-sm"
        >
          <Icon name="print" className="text-[18px]" />
          인쇄
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}
