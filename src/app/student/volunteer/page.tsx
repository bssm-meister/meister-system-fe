import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageMain, PageTitle } from "@/components/shell/page-layout";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { StatCard, StatTile, type Stat } from "@/components/ui/stat-card";
import { cn } from "@/lib/cn";
import { WaveProgress } from "./wave-progress";

export const metadata: Metadata = { title: "봉사시간" };

const stats: Stat[] = [
  {
    title: "인정 누적",
    icon: "volunteer_activism",
    iconClass: "bg-success-container text-success",
    value: "62h",
  },
  {
    title: "승인 대기",
    icon: "schedule",
    iconClass: "bg-warning-container text-warning",
    value: "6h",
  },
  {
    title: "목표 달성률",
    icon: "trending_up",
    iconClass: "bg-info-container text-info",
    value: "73%",
  },
  {
    title: "인성/직업의식 반영",
    icon: "workspace_premium",
    iconClass: "bg-primary-soft text-primary",
    value: "48",
    unit: "/ 60점",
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
  hasCertificate?: boolean;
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
    hasCertificate: true,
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
    hasCertificate: true,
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
    hasCertificate: true,
  },
];

export default function StudentVolunteerPage() {
  return (
    <PageMain>
      <div className="flex flex-col gap-gutter-md lg:gap-gutter-sm">
        <Breadcrumb items={["학생", "봉사시간"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <PageTitle>봉사시간</PageTitle>
          <div className="max-lg:w-full max-lg:grid max-lg:grid-cols-2 lg:flex lg:items-center gap-gutter-sm shrink-0">
            <Button
              variant="secondary"
              size="compact"
              dialog="volunteer-apply"
              className="gap-gutter-xs max-lg:min-h-11 max-lg:px-gutter-sm max-lg:rounded-full max-lg:border-outline-variant max-lg:text-label-md"
            >
              <Icon name="edit_document" className="text-[18px] text-primary max-lg:hidden" />
              사전 계획서 신청<span className="max-lg:hidden">&nbsp;(비포털)</span>
            </Button>
            <Button
              dialog="volunteer-apply"
              className="max-lg:order-first gap-gutter-xs max-lg:min-h-11 max-lg:px-gutter-md max-lg:rounded-full"
            >
              <Icon name="add" className="text-[18px]" />
              봉사활동 신청
            </Button>
          </div>
        </div>
      </div>
      <section
        aria-label="봉사시간 요약 지표"
        className="grid grid-cols-4 gap-gutter-md items-stretch max-lg:hidden"
      >
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>
      <Card aria-label="봉사시간 달성 진행률" className="gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="flex flex-col lg:flex-row lg:items-center lg:gap-gutter-sm">
            <h2 className="font-title text-title-md lg:text-title-lg text-on-surface">
              인증 봉사시간 달성률
            </h2>
            <span className="font-body text-body-sm text-on-surface-variant">
              졸업 권장 기준 85h
            </span>
          </div>
          <span className="font-headline text-headline-md lg:font-title lg:text-title-lg text-primary tabular-nums whitespace-nowrap shrink-0">
            62 / 85h
          </span>
        </div>
        <WaveProgress value={62} max={85} label="인증 봉사시간 62 / 85시간" />
        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs lg:hidden">
          {stats.map(({ title, value, unit }) => (
            <StatTile
              key={title}
              label={title}
              value={unit ? `${value} ${unit}` : value}
              valueClass={title === "승인 대기" ? "text-warning" : undefined}
            />
          ))}
        </div>
      </Card>
      <section aria-label="내 봉사활동 이력" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
            내 봉사활동 이력
          </h2>
          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            총 {rows.length}건
          </span>
        </div>
        <div className="flex flex-col gap-gutter-sm lg:hidden">
          {rows.map((item) => (
            <ListCard
              key={item.activity}
              title={item.activity}
              caption={`${item.activityDate} · ${item.place} · ${item.approvedHours} · ${item.source}`}
              trailing={
                <Badge tone={item.statusTone} size="sm">
                  {item.status}
                </Badge>
              }
            />
          ))}
        </div>
        <div className="bg-surface-container-lowest rounded-lg overflow-hidden max-lg:hidden">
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
                  <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap font-body text-body-sm text-on-surface-variant">
                    {item.hasCertificate ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
                      >
                        <Icon name="description" className="text-[16px]" />
                        확인서.pdf
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div
        role="note"
        className="rounded-lg bg-info-container/60 p-gutter-md flex items-center gap-gutter-sm max-lg:hidden"
      >
        <Icon name="info" className="text-[18px] text-info shrink-0" />
        <p className="font-body text-body-sm text-on-info-container">
          징계(선도) 봉사는 인증 봉사시간 85시간에 들어가지 않습니다.
        </p>
      </div>
    </PageMain>
  );
}
