"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ErrorNotice } from "@/components/ui/error-notice";
import { formatScore } from "@/lib/certification";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { studentApi, todayKstIso, useAcademicYear, useAuth } from "@/lib/api";
import type { CertificateType, CertificateView } from "@/lib/api/endpoints/student";

/** 비워 두면 로그인한 학생 본인의 인증서를 연다. */
export type CertificateData = { studentId?: number };

const types: Array<{ value: CertificateType; label: string }> = [
  { value: "yearly", label: "연간 평가서" },
  { value: "graduation", label: "졸업 인증서" },
];

export default function CertificatePrintDialog() {
  const input = useDialogData<CertificateData>({});
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const studentId = input.studentId ?? user?.student_id ?? null;

  const [type, setType] = useState<CertificateType>("yearly");
  const [includeAreas, setIncludeAreas] = useState(true);
  const {
    data: cert,
    error,
    reload,
  } = useKeyedLoad(`${studentId}:${type}:${year}`, async () => {
    if (studentId === null) throw new Error("학생 번호가 없는 계정입니다.");
    return studentApi.certificate(studentId, type === "yearly" ? { type, year } : { type });
  });

  const sheet = cert ? (
    <CertificateSheet
      cert={cert}
      year={year}
      type={type}
      includeScores={includeAreas}
    />
  ) : null;

  return (
    <DialogFrame
      confirmDiscard={false}
      labelledBy="cert-print-title"
      describedBy="cert-print-desc"
      className="max-w-[720px]"
    >
      <DialogHeader
        titleId="cert-print-title"
        title="인증서 인쇄"
        descriptionId="cert-print-desc"
        description="종류를 고르고 내용을 확인한 뒤 인쇄하세요"
      />
      <div className="grid md:grid-cols-2 gap-gutter-md md:gap-gutter-lg">
        <div className="max-md:order-last rounded-md bg-white text-black border border-outline-variant/50 p-gutter-lg min-h-48 flex flex-col justify-center">
          {sheet ??
            (error ? (
              <ErrorNotice onRetry={reload}>{error}</ErrorNotice>
            ) : (
              <p role="status" className="text-center font-body text-body-sm">
                인증서를 불러오는 중입니다...
              </p>
            ))}
        </div>
        <div className="flex flex-col gap-gutter-md">
          <SegmentedControl
            label="인증서 종류"
            items={types}
            onChange={(index) => setType(types[index].value)}
          />
          <label className="min-h-11 rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={includeAreas}
              onChange={(event) => setIncludeAreas(event.target.checked)}
              className="rounded-xs border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-body-md text-on-surface">영역별 점수 함께 표시</span>
          </label>
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            {type === "graduation"
              ? "졸업 인증서는 학교장 수여가 끝난 뒤에 나옵니다."
              : "학년도는 화면 위쪽에서 바꿀 수 있습니다."}
          </p>
        </div>
      </div>
      <DialogFooter>
        <Button variant="text" size="compact" pill closesDialog>
          닫기
        </Button>
        <Button
          size="md"
          pill
          disabled={!cert}
          onClick={() => window.print()}
          className="gap-gutter-sm"
        >
          <Icon name="print" className="text-[18px]" />
          인쇄
        </Button>
      </DialogFooter>
      {sheet ? createPortal(<PrintSheet>{sheet}</PrintSheet>, document.body) : null}
    </DialogFrame>
  );
}

/**
 * 인쇄할 때만 보이는 사본. 다이얼로그 안의 미리보기는 스크롤 상자에 갇혀 잘릴 수 있어서
 * body 바로 아래에 따로 두고, 인쇄하는 동안 나머지 화면을 모두 감춘다.
 */
function PrintSheet({ children }: { children: React.ReactNode }) {
  return (
    <div data-print-sheet className="hidden print:block bg-white text-black p-gutter-xl">
      <style>
        {`@media print { body > :not([data-print-sheet]) { display: none !important; } html, body { background: #fff !important; } }`}
      </style>
      {children}
    </div>
  );
}

type CertificateSheetProps = {
  cert: CertificateView;
  year: number;
  type: CertificateType;
  includeScores: boolean;
};

function formatKoreanDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${y}년 ${m}월 ${d}일`;
}

/** 화면 테마와 상관없이 흰 종이에 검은 글씨로 보인다. */
function CertificateSheet({ cert, year, type, includeScores }: CertificateSheetProps) {
  const { scores, area_grades: grades } = cert;
  const areas = [
    { label: "직업기초능력", value: scores.job_basic, grade: grades?.job_basic ?? "미달성" },
    { label: "전문기술역량", value: scores.major_tech, grade: grades?.major_tech ?? "미달성" },
    { label: "인성/직업의식", value: scores.personality, grade: grades?.personality ?? "미달성" },
    { label: "인문학적 소양", value: scores.humanities, grade: grades?.humanities ?? "미달성" },
    { label: "외국어능력", value: scores.language, grade: grades?.language ?? "미달성" },
  ];
  const displayDate = formatKoreanDate(cert.awarded_date ?? todayKstIso());

  return (
    <article className="flex flex-col gap-gutter-md text-black font-body">
      <div className="text-left text-body-sm tabular-nums">
        인증번호 제 {cert.certificate_no ?? "\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0"} 호
      </div>

      <h2 className="text-center font-headline text-headline-md tracking-wide py-gutter-xs">
        마이스터 역량 인증서
      </h2>

      <div className="flex justify-end">
        <dl className="grid grid-cols-[4.5rem_auto] gap-x-4 gap-y-0.5 text-body-sm leading-relaxed">
          <dt className="text-left">{cert.department ?? "소속"}</dt>
          <dd className="text-right tabular-nums">
            {cert.grade}학년 {cert.class_no}반
          </dd>
          <dt className="flex justify-between">
            <span>성</span>
            <span>명</span>
          </dt>
          <dd className="text-right">{cert.student_name}</dd>
          {cert.birth_date ? (
            <>
              <dt className="text-left">생년월일</dt>
              <dd className="text-right tabular-nums">{formatKoreanDate(cert.birth_date)}</dd>
            </>
          ) : null}
        </dl>
      </div>

      <p className="text-center text-body-md leading-relaxed py-gutter-sm text-pretty">
        위 학생은 {type === "graduation" ? "3년간" : `${year}학년도`} 부산소프트웨어마이스터고등학교
        <br />
        마이스터 역량을 아래와 같이 달성하였으므로
        <br />이 인증서를 수여함
      </p>

      <table className="w-full border-collapse border border-black/40 text-body-sm">
        <tbody>
          {areas.map((area) => (
            <tr key={area.label} className="border-b border-black/30 last:border-b-0">
              <td className="py-1.5 px-3 text-center">
                {area.label}{" "}
                <span className="font-semibold">{area.grade}</span>
                {includeScores ? (
                  <span className="text-black/70 tabular-nums"> ({formatScore(area.value)})</span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <footer className="flex flex-col items-center gap-gutter-sm pt-gutter-md text-center">
        <span className="text-body-sm tabular-nums">{displayDate}</span>
        <span className="font-title text-title-md tracking-wide">{cert.principal_name}</span>
      </footer>
    </article>
  );
}
