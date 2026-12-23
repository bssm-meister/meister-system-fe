import type { Role } from "./roles";

type Notice = {
  icon: string;
  tone: "info" | "error" | "success" | "warning";
  title: string;
  time: string;
  text: string;
};

export type Account = {
  username: string;
  email: string;
  passwordChangedAt: string;
  chips: string[];
  /** 역할마다 다른 소속 정보 */
  affiliation?: { label: string; value: string };
  notices: Notice[];
};

export const accounts: Record<Role, Account> = {
  student: {
    username: "2114",
    email: "seoyeon26@bssm.hs.kr",
    passwordChangedAt: "2026.09.02",
    chips: ["학생", "2학년 1반 14번"],
    affiliation: { label: "정담임", value: "이서연 선생님" },
    notices: [
      {
        icon: "fact_check",
        tone: "info",
        title: "심사 결과",
        time: "오늘 · 09:40",
        text: "2026 교내 SW 해커톤 우수상 증빙이 검토중 상태로 전환되었습니다.",
      },
      {
        icon: "report",
        tone: "error",
        title: "벌점 알림",
        time: "어제 · 18:20",
        text: "생활관 점호 지각으로 벌점 −2점이 반영되었습니다.",
      },
      {
        icon: "volunteer_activism",
        tone: "success",
        title: "봉사 승인",
        time: "2026.12.14",
        text: "지역아동센터 SW 멘토링 봉사시간 8h이 승인되었습니다.",
      },
    ],
  },
  teacher: {
    username: "t_lsy",
    email: "lsy@bssm.hs.kr",
    passwordChangedAt: "2026.09.01",
    chips: ["교사", "정담임"],
    affiliation: { label: "담당 학급", value: "2학년 1반" },
    notices: [
      {
        icon: "fact_check",
        tone: "info",
        title: "심사 요청",
        time: "오늘 · 09:12",
        text: "심사를 기다리는 증빙이 12건 있습니다.",
      },
      {
        icon: "volunteer_activism",
        tone: "warning",
        title: "봉사시간 미달",
        time: "어제 · 17:30",
        text: "담당 학생 가운데 올해 기준 시간을 채우지 못한 학생이 5명입니다.",
      },
      {
        icon: "gavel",
        tone: "success",
        title: "이의신청 접수",
        time: "2026.12.14",
        text: "심사 결과에 대한 이의신청이 새로 접수되었습니다.",
      },
    ],
  },
  admin: {
    username: "admin",
    email: "admin@bssm.hs.kr",
    passwordChangedAt: "2026.08.28",
    chips: ["관리자"],
    notices: [
      {
        icon: "upload_file",
        tone: "info",
        title: "일괄 등록",
        time: "오늘 · 10:05",
        text: "NEIS 봉사시간 파일의 미리보기가 준비되었습니다.",
      },
      {
        icon: "school",
        tone: "warning",
        title: "진급 확인",
        time: "어제 · 16:10",
        text: "진급 처리 전에 확인할 학생이 남아 있습니다.",
      },
      {
        icon: "manage_accounts",
        tone: "success",
        title: "가입 완료",
        time: "2026.12.14",
        text: "초대 코드로 가입한 계정이 사용자 목록에 추가되었습니다.",
      },
    ],
  },
};
