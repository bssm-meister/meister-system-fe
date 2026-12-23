import type { DialogId } from "@/components/dialogs/registry";
import type { BadgeTone } from "@/components/ui/badge";

export type EvidenceStatus =
  "제출완료" | "검토중" | "인정완료" | "재제출요청" | "반려" | "이의신청";

export type Evidence = {
  id: string;
  submittedAt: string;
  area: string;
  item: string;
  title: string;
  /** 심사 전이면 비어 있다 */
  score?: number;
  status: EvidenceStatus;
  file: { name: string; size: string };
  history: Array<{ text: string; by: string; at: string }>;
};

type StatusConfig = {
  tone: BadgeTone;
  /** 네 단계의 인증 절차 중 끝난 단계 수 */
  completedSteps: number;
  /** 이 상태에서 학생이 할 수 있는 일 */
  action?: { label: string; dialog: DialogId; destructive?: boolean };
};

export const statusConfig: Record<EvidenceStatus, StatusConfig> = {
  제출완료: {
    tone: "pending",
    completedSteps: 1,
    action: { label: "삭제", dialog: "delete-confirm", destructive: true },
  },
  검토중: { tone: "info", completedSteps: 1 },
  인정완료: {
    tone: "success",
    completedSteps: 2,
    action: { label: "이의신청", dialog: "appeal-create" },
  },
  재제출요청: {
    tone: "warning",
    completedSteps: 1,
    action: { label: "보완 재제출", dialog: "evidence-resubmit" },
  },
  반려: {
    tone: "error",
    completedSteps: 1,
    action: { label: "보완 재제출", dialog: "evidence-resubmit" },
  },
  이의신청: { tone: "appeal", completedSteps: 2 },
};

export const evidences: Evidence[] = [
  {
    id: "toeic",
    submittedAt: "2026.11.20",
    area: "외국어 능력",
    item: "공인 어학",
    title: "TOEIC 성적표 (2회차)",
    status: "제출완료",
    file: { name: "TOEIC_2회차.pdf", size: "0.8 MB" },
    history: [{ text: "증빙 자료 제출 완료", by: "김서연", at: "11.20 18:32" }],
  },
  {
    id: "hackathon",
    submittedAt: "2026.11.18",
    area: "전문기술역량",
    item: "대회",
    title: "교내 해커톤 장려상",
    status: "검토중",
    file: { name: "해커톤_장려상.pdf", size: "1.1 MB" },
    history: [
      { text: "확인 평가 시작", by: "심사 교사 이서연", at: "11.19 09:10" },
      { text: "증빙 자료 제출 완료", by: "김서연", at: "11.18 17:24" },
    ],
  },
  {
    id: "certificate",
    submittedAt: "2026.11.02",
    area: "전문기술역량",
    item: "자격증",
    title: "정보처리기능사 최종 합격",
    score: 40,
    status: "인정완료",
    file: { name: "합격증명서.pdf", size: "1.2 MB" },
    history: [
      { text: "확인 평가 완료 · 인정 점수 40점 부여", by: "심사 교사 이서연", at: "11.04 14:20" },
      { text: "증빙 자료 제출 완료", by: "김서연", at: "11.02 16:05" },
    ],
  },
  {
    id: "reading",
    submittedAt: "2026.10.27",
    area: "인문학적 소양",
    item: "독서",
    title: "3분기 독서 기록",
    status: "재제출요청",
    file: { name: "독서기록_3분기.pdf", size: "2.3 MB" },
    history: [
      { text: "보완 후 재제출 요청", by: "심사 교사 이서연", at: "10.29 11:40" },
      { text: "증빙 자료 제출 완료", by: "김서연", at: "10.27 20:11" },
    ],
  },
  {
    id: "council",
    submittedAt: "2026.10.15",
    area: "인성/직업의식",
    item: "교내 활동",
    title: "학생회 기획부 활동 보고",
    score: 0,
    status: "반려",
    file: { name: "학생회_활동보고.pdf", size: "0.6 MB" },
    history: [
      { text: "반려 · 활동 확인서 없음", by: "심사 교사 이서연", at: "10.17 13:05" },
      { text: "증빙 자료 제출 완료", by: "김서연", at: "10.15 16:48" },
    ],
  },
  {
    id: "capstone",
    submittedAt: "2026.09.30",
    area: "전문기술역량",
    item: "프로젝트",
    title: "졸업 작품 중간 산출물",
    score: 30,
    status: "이의신청",
    file: { name: "졸업작품_중간산출물.zip", size: "8.4 MB" },
    history: [
      { text: "이의신청 접수", by: "김서연", at: "10.05 10:22" },
      { text: "확인 평가 완료 · 인정 점수 30점 부여", by: "심사 교사 이서연", at: "10.02 15:37" },
      { text: "증빙 자료 제출 완료", by: "김서연", at: "09.30 19:02" },
    ],
  },
];
