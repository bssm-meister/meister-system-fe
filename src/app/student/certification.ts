import type { CertificateData } from "@/components/dialogs/certificate-print-dialog";
import type { EvidenceDetailData } from "@/components/dialogs/evidence-detail-dialog";
import type { BadgeTone } from "@/components/ui/badge";

/** 5개 공식 인증 영역의 점수 */
export const areas = [
  {
    name: "전공·직무",
    fullName: "전공·직무 역량",
    score: 195,
    max: 250,
    note: "자격증 2 · 해커톤 1",
    barClass: "bg-primary",
  },
  {
    name: "외국어",
    fullName: "외국어·글로벌",
    score: 130,
    max: 150,
    note: "TOEIC 780점 달성",
    barClass: "bg-serenity",
  },
  {
    name: "인성·봉사",
    fullName: "인성·봉사",
    score: 145,
    max: 200,
    note: "봉사 62h 반영",
    barClass: "bg-primary",
  },
  {
    name: "독서·인문",
    fullName: "독서·인문",
    score: 124,
    max: 150,
    note: "독서기록 8편 인정",
    barClass: "bg-serenity",
  },
  {
    name: "기초학력",
    fullName: "기초학력·자기계발",
    score: 120,
    max: 150,
    note: "교과 성취도 우수",
    barClass: "bg-primary",
  },
];

type Evidence = {
  area: string;
  item: string;
  fileName: string;
  status: string;
  statusTone: BadgeTone;
  score: string;
  submittedAt: string;
};

export const evidences: Evidence[] = [
  {
    area: "전공·직무",
    item: "정보처리기능사 자격증 사본",
    fileName: "정보처리기능사_김서연.jpg",
    status: "재제출요청",
    statusTone: "warning",
    score: "40점",
    submittedAt: "2026.12.10",
  },
  {
    area: "전공·직무",
    item: "2026 교내 SW 해커톤 우수상",
    fileName: "해커톤_우수상_김서연.pdf",
    status: "검토중",
    statusTone: "info",
    score: "35점",
    submittedAt: "2026.12.12",
  },
  {
    area: "외국어",
    item: "TOEIC 780점 성적표",
    fileName: "TOEIC_성적표_김서연.pdf",
    status: "인정완료",
    statusTone: "success",
    score: "30점",
    submittedAt: "2026.12.04",
  },
  {
    area: "독서·인문",
    item: "독서감상문: 클린 아키텍처",
    fileName: "독서감상문_클린아키텍처.pdf",
    status: "제출완료",
    statusTone: "pending",
    score: "15점",
    submittedAt: "2026.12.14",
  },
  {
    area: "전공·직무",
    item: "외부 오픈소스 컨트리뷰션",
    fileName: "오픈소스_기여내역.pdf",
    status: "이의신청",
    statusTone: "appeal",
    score: "25점",
    submittedAt: "2026.11.29",
  },
  {
    area: "기초학력",
    item: "교외 코딩 캠프 수료증",
    fileName: "코딩캠프_수료증.jpg",
    status: "반려",
    statusTone: "error",
    score: "0점",
    submittedAt: "2026.11.21",
  },
];

/** 인증서 인쇄 다이얼로그에 넘길 값 */
export const certificate: CertificateData = {
  student: "김서연",
  score: "714 / 900",
  grade: "S등급 · 인증 수여",
};

/** 증빙 상세 다이얼로그에 넘길 값 */
export function toEvidenceDetail(evidence: Evidence): EvidenceDetailData {
  const { area, item, fileName, status, statusTone, score, submittedAt } = evidence;
  const history: EvidenceDetailData["history"] = [{ label: "제출", at: submittedAt }];
  if (status !== "제출완료") history.push({ label: "심사 중" });
  if (status !== "제출완료" && status !== "검토중") history.push({ label: status });

  return {
    title: item,
    area,
    submittedAt,
    status,
    statusTone,
    score,
    reviewer: "박지훈",
    fileName,
    history,
  };
}
