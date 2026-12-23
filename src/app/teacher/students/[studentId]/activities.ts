import type { BadgeTone } from "@/components/ui/badge";
import { initialSubmissions, statusTones } from "../../evidence/submissions";
import type { Student } from "../students";

export type Activity = {
  icon: string;
  iconClass: string;
  title: string;
  /** 제목 옆에 붙는 점수나 시간 */
  amount?: string;
  amountClass?: string;
  caption: string;
  status: string;
  tone: BadgeTone;
};

/** 원본 화면에 나오는 학생의 최근 활동 */
const recorded: Record<string, Activity[]> = {
  "2107": [
    {
      icon: "description",
      iconClass: "bg-info-container text-info",
      title: "TOEIC 성적표",
      caption: "2026.11.20 · 외국어 능력 / 공인 어학",
      status: "제출완료",
      tone: "info",
    },
    {
      icon: "gavel",
      iconClass: "bg-error-container text-error",
      title: "기숙사 점호 불참",
      amount: "−3",
      amountClass: "text-error",
      caption: "2026.11.19 · 생활규정 · 박지훈 (일반교사)",
      status: "벌점",
      tone: "error",
    },
    {
      icon: "volunteer_activism",
      iconClass: "bg-warning-container text-warning",
      title: "복지관 급식 지원",
      amount: "4h",
      amountClass: "text-on-surface-variant",
      caption: "2026.11.16 · 교외 봉사 · 부산진구노인복지관",
      status: "대기",
      tone: "warning",
    },
    {
      icon: "menu_book",
      iconClass: "bg-warning-container text-warning",
      title: "3분기 독서 기록",
      caption: "2026.11.08 · 인문학적 소양 / 독서",
      status: "재제출요청",
      tone: "error",
    },
  ],
};

/** 따로 적어 둔 활동이 없는 학생은 심사 목록에 있는 증빙을 보인다. */
export function activitiesOf(student: Student): Activity[] {
  return (
    recorded[student.id] ??
    initialSubmissions
      .filter((submission) => submission.student === `${student.name} ${student.id}`)
      .map((submission) => ({
        icon: "description",
        iconClass: "bg-info-container text-info",
        title: submission.title,
        caption: `2026.${submission.submittedAt} · ${submission.area} / ${submission.item}`,
        status: submission.status,
        tone: statusTones[submission.status],
      }))
  );
}
