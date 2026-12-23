import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "봉사시간" };

const stats: Array<{
  title: string;
  icon: string;
  className: string;
  content: React.ReactNode;
  className2: string;
}> = [
  {
    title: "인정 누적",
    icon: "volunteer_activism",
    className: "bg-success-container text-success",
    content: "62h",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    title: "승인 대기",
    icon: "schedule",
    className: "bg-warning-container text-warning",
    content: "6h",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    title: "목표 달성률",
    icon: "trending_up",
    className: "bg-info-container text-info",
    content: "73%",
    className2: "font-headline text-headline-lg text-on-surface",
  },
  {
    title: "인성/직업의식 반영",
    icon: "workspace_premium",
    className: "bg-primary-soft text-primary",
    content: (
      <>
        <span className="font-headline text-headline-lg text-on-surface">48</span>
        <span className="font-title text-title-md text-on-surface-variant">/ 60점</span>
      </>
    ),
    className2: "flex items-baseline gap-gutter-xs whitespace-nowrap",
  },
];

const columns: Array<{ caption: string; className?: string }> = [
  { caption: "활동명" },
  { caption: "교내/교외", className: "whitespace-nowrap" },
  { caption: "기관", className: "whitespace-nowrap" },
  { caption: "활동일", className: "whitespace-nowrap" },
  { caption: "인정 시간", className: "text-right whitespace-nowrap" },
  { caption: "등록 경로", className: "whitespace-nowrap" },
  { caption: "상태", className: "whitespace-nowrap" },
  { caption: "확인서", className: "text-right whitespace-nowrap" },
];

const rows: Array<{
  activity: string;
  place: string;
  organization: string;
  activityDate: string;
  approvedHours: string;
  source: string;
  sourceTone: BadgeTone;
  status: string;
  statusTone: BadgeTone;
  certificate: React.ReactNode;
  certificateClass?: string;
}> = [
  {
    activity: "복지관 급식 지원",
    place: "교외",
    organization: "강서구종합사회복지관",
    activityDate: "2026.11.16",
    approvedHours: "4h",
    source: "학생 신청",
    sourceTone: "primary",
    status: "대기",
    statusTone: "warning",
    certificate: (
      <button
        type="button"
        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
      >
        <Icon name="description" className="text-[16px]" />
        <span>확인서.pdf</span>
      </button>
    ),
  },
  {
    activity: "학교 축제 운영 지원",
    place: "교내",
    organization: "부산소프트웨어마이스터고",
    activityDate: "2026.11.08",
    approvedHours: "4h",
    source: "교사 직접 부여",
    sourceTone: "serenity",
    status: "승인",
    statusTone: "success",
    certificate: "—",
    certificateClass: "font-body text-body-sm text-on-surface-variant",
  },
  {
    activity: "지역 아동센터 학습 멘토링",
    place: "교외",
    organization: "녹산지역아동센터",
    activityDate: "2026.10.25",
    approvedHours: "3h",
    source: "학생 신청",
    sourceTone: "primary",
    status: "승인",
    statusTone: "success",
    certificate: (
      <button
        type="button"
        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
      >
        <Icon name="description" className="text-[16px]" />
        <span>확인서.pdf</span>
      </button>
    ),
  },
  {
    activity: "SW 진로체험 박람회 안내",
    place: "교내",
    organization: "부산소프트웨어마이스터고",
    activityDate: "2026.10.12",
    approvedHours: "6h",
    source: "Excel 일괄 등록",
    sourceTone: "neutral",
    status: "승인",
    statusTone: "success",
    certificate: "—",
    certificateClass: "font-body text-body-sm text-on-surface-variant",
  },
  {
    activity: "도서관 서가 정리 봉사",
    place: "교외",
    organization: "명지도서관",
    activityDate: "2026.09.28",
    approvedHours: "2h",
    source: "학생 신청",
    sourceTone: "primary",
    status: "반려",
    statusTone: "error",
    certificate: (
      <button
        type="button"
        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
      >
        <Icon name="description" className="text-[16px]" />
        <span>확인서.pdf</span>
      </button>
    ),
  },
];

export default function StudentVolunteerPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>학생</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">봉사시간</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-on-surface">봉사시간</h1>
          <div className="flex items-center gap-gutter-sm shrink-0">
            <Button
              variant="secondary"
              size="compact"
              dialog="volunteer-apply"
              className="gap-gutter-xs"
            >
              <Icon name="edit_document" className="text-[18px] text-primary" />
              사전 계획서 신청 (비포털)
            </Button>
            <Button variant="primary" size="md" dialog="volunteer-apply" className="gap-gutter-xs">
              <Icon name="add" className="text-[18px]" />
              봉사활동 신청
            </Button>
          </div>
        </div>
      </div>
      <section
        aria-label="봉사시간 요약 지표"
        className="grid grid-cols-4 gap-gutter-md items-stretch"
      >
        {stats.map((item) => (
          <article
            key={item.title}
            className="h-full bg-surface-container-lowest rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-title text-title-md text-on-surface-variant">{item.title}</span>
              <div
                className={cn(
                  "w-8 h-8 rounded-md flex items-center justify-center shrink-0",
                  item.className,
                )}
              >
                <Icon name={item.icon} className="text-[18px]" />
              </div>
            </div>
            <div className={cn("tabular-nums", item.className2)}>{item.content}</div>
          </article>
        ))}
      </section>
      <section
        aria-label="봉사시간 달성 진행률"
        className="bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">인증 봉사시간 달성률</h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              졸업 권장 기준 85h
            </span>
          </div>
          <span className="font-title text-title-lg text-primary tabular-nums whitespace-nowrap">
            62 / 85h
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={62}
          aria-valuemin={0}
          aria-valuemax={85}
          aria-label="인증 봉사시간 62 / 85시간"
          className="w-full h-5 flex items-center overflow-hidden"
        >
          <svg
            viewBox="0 0 1000 20"
            preserveAspectRatio="none"
            className="w-full h-5"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="wave-fill-clip">
                <rect x="0" y="0" width="729" height="20" />
              </clipPath>
            </defs>
            <path
              d="M0 10 Q 12.5 3, 25 10 T 50 10 T 75 10 T 100 10 T 125 10 T 150 10 T 175 10 T 200 10 T 225 10 T 250 10 T 275 10 T 300 10 T 325 10 T 350 10 T 375 10 T 400 10 T 425 10 T 450 10 T 475 10 T 500 10 T 525 10 T 550 10 T 575 10 T 600 10 T 625 10 T 650 10 T 675 10 T 700 10 T 725 10 T 750 10 T 775 10 T 800 10 T 825 10 T 850 10 T 875 10 T 900 10 T 925 10 T 950 10 T 975 10 T 1000 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              className="text-surface-container-highest"
            />
            <path
              clipPath="url(#wave-fill-clip)"
              d="M0 10 Q 12.5 3, 25 10 T 50 10 T 75 10 T 100 10 T 125 10 T 150 10 T 175 10 T 200 10 T 225 10 T 250 10 T 275 10 T 300 10 T 325 10 T 350 10 T 375 10 T 400 10 T 425 10 T 450 10 T 475 10 T 500 10 T 525 10 T 550 10 T 575 10 T 600 10 T 625 10 T 650 10 T 675 10 T 700 10 T 725 10 T 750 10 T 775 10 T 800 10 T 825 10 T 850 10 T 875 10 T 900 10 T 925 10 T 950 10 T 975 10 T 1000 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              className="text-primary"
            />
          </svg>
        </div>
      </section>
      <section aria-label="내 봉사활동 이력" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">내 봉사활동 이력</h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 5건
          </span>
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                      item.className,
                    )}
                  >
                    {item.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((item) => (
                <tr
                  key={item.activity}
                  className="hover:bg-surface-container-low/50 transition-colors duration-state-change"
                >
                  <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                    {item.activity}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    {item.place}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                    {item.organization}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                    {item.activityDate}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                    {item.approvedHours}
                  </td>
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <Badge tone={item.sourceTone}>{item.source}</Badge>
                  </td>
                  <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                    <Badge tone={item.statusTone}>{item.status}</Badge>
                  </td>
                  <td
                    className={cn(
                      "px-gutter-md py-gutter-md text-right whitespace-nowrap",
                      item.certificateClass,
                    )}
                  >
                    {item.certificate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div
        role="note"
        className="rounded-lg bg-info-container/60 p-gutter-md flex items-center gap-gutter-sm"
      >
        <Icon name="info" className="text-[18px] text-info shrink-0" />
        <p className="font-body text-body-sm text-on-info-container">
          징계(선도) 봉사는 인증 봉사시간 85시간에 들어가지 않습니다.
        </p>
      </div>
    </main>
  );
}
