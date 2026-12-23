import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { EvidenceBrowser } from "./evidence-browser";

export const metadata: Metadata = { title: "증빙 내역" };

const progressSteps: Array<{ content: React.ReactNode; label: string; className: string }> = [
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-success text-on-success inline-flex items-center justify-center shrink-0">
          <Icon name="check" className="text-[14px]" />
        </span>
        <span className="flex-1 h-0.5 bg-success" />
      </>
    ),
    label: "온라인 입력",
    className: "text-on-surface",
  },
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-success text-on-success inline-flex items-center justify-center shrink-0">
          <Icon name="check" className="text-[14px]" />
        </span>
        <span className="flex-1 h-0.5 bg-outline-variant/40" />
      </>
    ),
    label: "확인 평가",
    className: "text-on-surface",
  },
  {
    content: (
      <>
        <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums shrink-0">
          3
        </span>
        <span className="flex-1 h-0.5 bg-outline-variant/40" />
      </>
    ),
    label: "인증위 심의",
    className: "text-on-surface-variant",
  },
  {
    content: (
      <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant inline-flex items-center justify-center font-label text-label-md tabular-nums shrink-0">
        4
      </span>
    ),
    label: "학교장 수여",
    className: "text-on-surface-variant",
  },
];

const evidenceMeta = [
  { caption: "영역/항목", title: "전문기술역량 / 자격증", className: "font-title text-title-md" },
  { caption: "제출일", title: "2026.11.02", className: "font-body text-body-md tabular-nums" },
  { caption: "인정 점수", title: "40", className: "font-title text-title-md tabular-nums" },
  { caption: "심사 교사", title: "이서연", className: "font-body text-body-md" },
];

export default function StudentEvidencePage() {
  return (
    <div className="flex-1 flex min-w-0">
      <EvidenceBrowser />
      <aside
        aria-label="선택된 증빙 상세 패널"
        className="w-[400px] shrink-0 bg-surface-container-lowest border-l border-outline-variant/40 p-gutter-lg flex flex-col justify-between gap-gutter-lg"
      >
        <div className="flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <span className="font-label text-label-md text-on-surface-variant">
                증빙 상세 정보
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface text-balance">
                정보처리기능사 최종 합격
              </h2>
            </div>
            <Badge tone="success" className="shrink-0 whitespace-nowrap mt-1">
              인정완료
            </Badge>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">인증 진행 단계</span>
            <ol aria-label="인증 진행 단계" className="grid grid-cols-4 gap-gutter-xs">
              {progressSteps.map((item) => (
                <li key={item.label} className="flex flex-col gap-gutter-xs">
                  <div className="flex items-center gap-gutter-xs">{item.content}</div>
                  <span className={cn("font-label text-label-md leading-tight", item.className)}>
                    {item.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <dl className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-lg p-gutter-md">
            {evidenceMeta.map((item) => (
              <div key={item.caption}>
                <dt className="font-label text-label-md text-on-surface-variant">{item.caption}</dt>
                <dd className={cn("text-on-surface mt-0.5", item.className)}>{item.title}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">첨부파일</span>
            <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                  <Icon name="description" className="text-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="font-body text-body-md text-on-surface">합격증명서.pdf</div>
                  <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                    1.2 MB
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="font-label text-label-md text-primary hover:underline shrink-0 whitespace-nowrap"
              >
                첨부파일 열기
              </button>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">
              첨부파일은 60초 동안 유효한 일회용 링크로 열립니다.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">처리 이력</span>
            <ul className="divide-y divide-outline-variant/40">
              <li className="py-gutter-sm first:pt-0 flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface">
                    확인 평가 완료 · 인정 점수 40점 부여
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">
                    심사 교사 이서연
                  </span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                  11.04 14:20
                </span>
              </li>
              <li className="py-gutter-sm last:pb-0 flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-sm text-on-surface">
                    증빙 자료 제출 완료
                  </span>
                  <span className="font-label text-label-md text-on-surface-variant">김서연</span>
                </div>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                  11.02 16:05
                </span>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-gutter-md border-t border-outline-variant/40">
          <Button variant="secondary" size="compact" dialog="appeal-create" className="w-full">
            이의신청
          </Button>
        </div>
      </aside>
    </div>
  );
}
