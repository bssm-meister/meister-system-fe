import type { AppealReviewData } from "@/components/dialogs/appeal-review-dialog";
import type { BadgeTone } from "@/components/ui/badge";

export type SubmissionStatus =
  "제출완료" | "검토중" | "이의신청" | "인정완료" | "재제출요청" | "반려";

export type Submission = {
  id: string;
  submittedAt: string;
  student: string;
  area: string;
  item: string;
  title: string;
  suggested: number;
  /** 심사를 마쳤거나 이의신청 중일 때의 인정 점수 */
  score?: number;
  status: SubmissionStatus;
  file: { name: string; size: string };
  aiNote: string;
  appeal?: Pick<AppealReviewData, "receivedAt" | "reason" | "max" | "comment">;
};

export const statusTones: Record<SubmissionStatus, BadgeTone> = {
  제출완료: "pending",
  검토중: "info",
  이의신청: "appeal",
  인정완료: "success",
  재제출요청: "warning",
  반려: "error",
};

export const pendingStatuses: SubmissionStatus[] = ["제출완료", "검토중"];

/** 심사 대기는 12건이고 목록에는 앞의 10건만 싣는다. */
export const unlistedPendingCount = 2;

export const initialSubmissions: Submission[] = [
  {
    id: "toeic",
    submittedAt: "11.20",
    student: "김민준 2107",
    area: "외국어 능력",
    item: "공인 어학",
    title: "TOEIC 성적표 (2회차)",
    suggested: 35,
    status: "제출완료",
    file: { name: "TOEIC_2회차.pdf", size: "1.1 MB" },
    aiNote: "총점 785점은 3구간(750–849)으로 35점이 권장됩니다.",
  },
  {
    id: "linux",
    submittedAt: "11.19",
    student: "정우진 2104",
    area: "전문기술역량",
    item: "자격증",
    title: "리눅스마스터 2급",
    suggested: 30,
    status: "제출완료",
    file: { name: "리눅스마스터_2급.pdf", size: "0.9 MB" },
    aiNote: "국가공인 민간자격 2급으로 30점이 권장됩니다.",
  },
  {
    id: "hackathon",
    submittedAt: "11.18",
    student: "한소희 2112",
    area: "전문기술역량",
    item: "대회",
    title: "교내 해커톤 장려상",
    suggested: 20,
    status: "검토중",
    file: { name: "해커톤_장려상.pdf", size: "1.4 MB" },
    aiNote: "교내 대회 장려상은 1구간으로 20점이 권장됩니다.",
  },
  {
    id: "reading",
    submittedAt: "11.18",
    student: "오태민 2119",
    area: "인문학적 소양",
    item: "독서",
    title: "4분기 독서 감상문",
    suggested: 15,
    status: "제출완료",
    file: { name: "독서감상문_4분기.pdf", size: "0.5 MB" },
    aiNote: "분기별 감상문 3편을 채워 15점이 권장됩니다.",
  },
  {
    id: "engineer",
    submittedAt: "11.17",
    student: "박서준 2108",
    area: "전문기술역량",
    item: "자격증",
    title: "정보처리기능사",
    suggested: 40,
    status: "제출완료",
    file: { name: "정보처리기능사_합격증.pdf", size: "1.2 MB" },
    aiNote: "국가기술자격 기능사로 40점이 권장됩니다.",
  },
  {
    id: "speaking",
    submittedAt: "11.16",
    student: "최유진 2115",
    area: "외국어 능력",
    item: "공인 어학",
    title: "TOEIC Speaking IM3",
    suggested: 30,
    status: "검토중",
    file: { name: "TOEIC_Speaking.pdf", size: "0.7 MB" },
    aiNote: "IM3 등급은 2구간으로 30점이 권장됩니다.",
  },
  {
    id: "capstone",
    submittedAt: "11.15",
    student: "강민서 2102",
    area: "전문기술역량",
    item: "프로젝트",
    title: "교내 캡스톤 프로젝트",
    suggested: 35,
    status: "제출완료",
    file: { name: "캡스톤_결과보고서.pdf", size: "4.8 MB" },
    aiNote: "팀 프로젝트 결과물과 기여 내역이 있어 35점이 권장됩니다.",
  },
  {
    id: "council",
    submittedAt: "11.14",
    student: "이도현 2110",
    area: "인성/직업의식",
    item: "교내 활동",
    title: "학생회 홍보부 활동",
    suggested: 15,
    status: "검토중",
    file: { name: "학생회_활동확인서.pdf", size: "0.4 MB" },
    aiNote: "한 학기 이상 활동해 15점이 권장됩니다.",
  },
  {
    id: "lecture",
    submittedAt: "11.13",
    student: "윤채원 2118",
    area: "인문학적 소양",
    item: "인문",
    title: "인문학 특강 소감문",
    suggested: 10,
    status: "제출완료",
    file: { name: "인문학특강_소감문.pdf", size: "0.3 MB" },
    aiNote: "특강 1회 참여로 10점이 권장됩니다.",
  },
  {
    id: "math",
    submittedAt: "11.12",
    student: "배준혁 2109",
    area: "기초학력",
    item: "교과",
    title: "수학 경시대회 장려",
    suggested: 20,
    status: "제출완료",
    file: { name: "수학경시_상장.pdf", size: "0.8 MB" },
    aiNote: "교내 경시대회 장려상으로 20점이 권장됩니다.",
  },
  {
    id: "appeal-hackathon",
    submittedAt: "11.08",
    student: "한소희 2112",
    area: "전문기술역량",
    item: "대회",
    title: "교내 해커톤 장려상",
    suggested: 25,
    score: 20,
    status: "이의신청",
    file: { name: "해커톤_장려상.pdf", size: "1.4 MB" },
    aiNote: "대회 규정의 3위는 2구간으로 25점이 권장됩니다.",
    appeal: {
      receivedAt: "11.22",
      reason: "대회 규정상 장려상은 3위에 해당하므로 2구간 점수(25점)가 맞다고 생각합니다.",
      max: 40,
      comment: "수상 등급표 기준 3위가 맞아 2구간으로 다시 산정했습니다.",
    },
  },
  {
    id: "appeal-volunteer",
    submittedAt: "11.05",
    student: "오태민 2119",
    area: "인성/직업의식",
    item: "교내 활동",
    title: "도서부 운영 활동",
    suggested: 15,
    score: 10,
    status: "이의신청",
    file: { name: "도서부_활동확인서.pdf", size: "0.4 MB" },
    aiNote: "두 학기 연속 활동은 15점이 권장됩니다.",
    appeal: {
      receivedAt: "11.20",
      reason:
        "1학기에도 활동했는데 2학기 기록만 반영되었습니다. 1학기 확인서를 함께 확인해 주세요.",
      max: 20,
    },
  },
  {
    id: "appeal-opensource",
    submittedAt: "11.01",
    student: "강민서 2102",
    area: "전문기술역량",
    item: "프로젝트",
    title: "오픈소스 기여",
    suggested: 25,
    score: 15,
    status: "이의신청",
    file: { name: "오픈소스_기여내역.pdf", size: "2.0 MB" },
    aiNote: "병합된 기여가 3건으로 25점이 권장됩니다.",
    appeal: {
      receivedAt: "11.18",
      reason: "심사 이후에 병합된 기여 2건이 더 있습니다. 병합 내역을 첨부했습니다.",
      max: 40,
    },
  },
  {
    id: "done-sqld",
    submittedAt: "11.10",
    student: "최유진 2115",
    area: "전문기술역량",
    item: "자격증",
    title: "SQL 개발자 (SQLD)",
    suggested: 30,
    score: 30,
    status: "인정완료",
    file: { name: "SQLD_합격증.pdf", size: "0.9 MB" },
    aiNote: "국가공인 민간자격으로 30점이 권장됩니다.",
  },
  {
    id: "done-jlpt",
    submittedAt: "11.09",
    student: "윤채원 2118",
    area: "외국어 능력",
    item: "공인 어학",
    title: "JLPT N2 합격증",
    suggested: 35,
    score: 35,
    status: "인정완료",
    file: { name: "JLPT_N2.pdf", size: "0.6 MB" },
    aiNote: "N2 합격은 3구간으로 35점이 권장됩니다.",
  },
  {
    id: "done-reading",
    submittedAt: "11.07",
    student: "배준혁 2109",
    area: "인문학적 소양",
    item: "독서",
    title: "3분기 독서 감상문",
    suggested: 15,
    status: "재제출요청",
    file: { name: "독서감상문_3분기.pdf", size: "0.5 MB" },
    aiNote: "감상문이 2편이라 기준(3편)에 모자랍니다.",
  },
];
