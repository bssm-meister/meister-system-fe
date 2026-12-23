import Link from "next/link";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/ui/fab";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { areas, certificate, evidences, toEvidenceDetail } from "./certification";

const recentEvidences = evidences.slice(0, 3);

/** 모바일의 내 인증 현황 */
export function MobileDashboard() {
  return (
    <div className="flex flex-col gap-gutter-md lg:hidden">
      <div className="flex items-center justify-between gap-gutter-sm">
        <div>
          <span className="font-body text-body-sm text-on-surface-variant">2학년 1반 · 김서연</span>
          <h1 className="font-headline text-headline-lg text-on-surface">내 인증 현황</h1>
        </div>
        <Button size="compact" dialog="evidence-submit" className="gap-gutter-xs shrink-0">
          <Icon name="upload_file" className="text-[18px]" />
          증빙 제출
        </Button>
      </div>
      <article className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-md bg-success-container text-success flex items-center justify-center shrink-0">
              <Icon name="workspace_premium" className="text-[20px]" />
            </div>
            <div>
              <h2 className="font-title text-title-lg text-on-surface">총 인증 점수</h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                2026 학년도 · 기준 650점
              </p>
            </div>
          </div>
          <Badge tone="success" role="status" className="shrink-0">
            인증 가능
          </Badge>
        </header>
        <div className="flex items-center justify-between tabular-nums">
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-display text-display-md-mobile text-on-surface">714</span>
            <span className="font-body text-body-lg text-on-surface-variant">/ 900점</span>
          </div>
          <span className="font-label text-label-lg text-success">79.3% 달성</span>
        </div>
        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-outline-variant/30">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between font-label text-label-md">
              <span className="text-on-surface-variant">봉사시간</span>
              <span className="text-on-surface tabular-nums">62 / 85h</span>
            </div>
            <ProgressBar value={62} max={85} />
          </div>
          <div className="flex items-center justify-end gap-gutter-xs tabular-nums">
            <Badge tone="success">상점 +8</Badge>
            <Badge tone="error">벌점 −2</Badge>
          </div>
        </div>
      </article>
      <DialogButton
        dialog="evidence-resubmit"
        className="w-full text-left rounded-lg bg-warning-container/70 p-gutter-md flex items-center justify-between gap-gutter-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="flex items-center gap-gutter-sm min-w-0">
          <span className="w-8 h-8 rounded-md bg-warning-container text-warning flex items-center justify-center shrink-0">
            <Icon name="error" className="text-[18px]" />
          </span>
          <span className="min-w-0 flex flex-col text-on-warning-container">
            <span className="font-title text-title-md">재제출 요청 1건</span>
            <span className="font-body text-body-sm truncate">
              정보처리기능사 자격증 사본 보완 필요
            </span>
          </span>
        </span>
        <Icon name="chevron_right" className="text-[20px] text-on-warning-container shrink-0" />
      </DialogButton>
      <section aria-label="영역별 점수" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-title text-title-lg text-on-surface">5개 영역별 현황</h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 900점 만점
          </span>
        </div>
        <ul className="bg-surface-container-lowest rounded-lg divide-y divide-outline-variant/30">
          {areas.map((area) => (
            <li key={area.name} className="p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-on-surface">{area.fullName}</span>
                <span className="font-label text-label-lg text-primary tabular-nums">
                  {area.score} / {area.max}점
                </span>
              </div>
              <ProgressBar value={area.score} max={area.max} barClassName={area.barClass} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="최근 증빙 내역" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between px-gutter-xs">
          <h2 className="font-title text-title-lg text-on-surface">최근 증빙 내역</h2>
          <Link href="/student/evidence" className="font-label text-label-lg text-primary">
            전체 {evidences.length}건
          </Link>
        </div>
        <ul className="flex flex-col gap-gutter-sm">
          {recentEvidences.map((evidence) => (
            <li key={evidence.item}>
              <DialogButton
                dialog="evidence-detail"
                dialogData={toEvidenceDetail(evidence)}
                className="w-full text-left bg-surface-container-lowest rounded-lg p-gutter-md flex items-center justify-between gap-gutter-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="min-w-0 flex flex-col gap-gutter-xs">
                  <span className="flex items-center gap-gutter-xs">
                    <Badge tone={evidence.statusTone} className="py-0.5!">
                      {evidence.status}
                    </Badge>
                    <span className="font-label text-label-md text-on-surface-variant">
                      {evidence.area}
                    </span>
                  </span>
                  <span className="font-title text-title-md text-on-surface truncate">
                    {evidence.item}
                  </span>
                </span>
                <span className="flex flex-col text-right shrink-0 tabular-nums">
                  <span className="font-title text-title-md text-on-surface">{evidence.score}</span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    {evidence.submittedAt.slice(5)}
                  </span>
                </span>
              </DialogButton>
            </li>
          ))}
        </ul>
      </section>
      <Fab icon="print" label="인증서" dialog="certificate-print" dialogData={certificate} />
    </div>
  );
}
