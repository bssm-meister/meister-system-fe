import type { DialogId } from "@/components/dialogs/registry";

export type Role = "student" | "teacher" | "admin";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  /** 모바일 하단 탭에 쓰는 짧은 이름. 없으면 '더보기' 시트에 들어간다. */
  tab?: string;
};

export type RoleConfig = {
  home: string;
  nav: NavItem[];
  cta: { label: string; icon: string; dialog: DialogId };
  /** '더보기' 시트에서 바로 여는 작업 */
  shortcuts?: Array<{ label: string; icon: string; dialog: DialogId }>;
  /** 모바일 상단바에 뒤로 가기를 보이는 하위 화면 */
  detail?: { parent: string; title: string };
  /** 화면에 주 버튼이 따로 없어 메뉴의 버튼을 강조하는 경로 */
  primaryCtaPaths: string[];
  scope: string;
  user: { name: string; caption?: string; initials: string };
};

export const roles: Record<Role, RoleConfig> = {
  student: {
    home: "/student",
    nav: [
      { href: "/student", label: "내 현황", icon: "dashboard", tab: "내 현황" },
      { href: "/student/evidence", label: "증빙 내역", icon: "fact_check", tab: "증빙" },
      { href: "/student/volunteer", label: "봉사시간", icon: "volunteer_activism", tab: "봉사" },
      { href: "/student/points", label: "상벌점", icon: "stars", tab: "상벌점" },
      { href: "/student/ai", label: "AI 인증 코치", icon: "smart_toy", tab: "AI" },
    ],
    cta: { label: "증빙 제출", icon: "upload_file", dialog: "evidence-submit" },
    primaryCtaPaths: ["/student", "/student/points", "/student/mypage"],
    scope: "학생 · 2학년 1반",
    user: { name: "김서연", caption: "2114", initials: "서연" },
  },
  teacher: {
    home: "/teacher",
    nav: [
      { href: "/teacher", label: "대시보드", icon: "dashboard", tab: "대시보드" },
      { href: "/teacher/evidence", label: "증빙 심사", icon: "fact_check", tab: "심사" },
      { href: "/teacher/volunteer", label: "봉사시간", icon: "volunteer_activism", tab: "봉사" },
      { href: "/teacher/students", label: "담당 학생", icon: "groups", tab: "학생" },
      { href: "/teacher/points", label: "상벌점 관리", icon: "stars" },
      { href: "/teacher/ai", label: "AI 교사 도우미", icon: "smart_toy" },
    ],
    cta: { label: "실적 등록", icon: "add_circle", dialog: "record-register" },
    shortcuts: [{ label: "일회용 임시 항목 만들기", icon: "add_task", dialog: "temp-item-create" }],
    detail: { parent: "/teacher/students", title: "학생 상세" },
    primaryCtaPaths: ["/teacher", "/teacher/students", "/teacher/mypage"],
    scope: "정담임 · 2학년 1반",
    user: { name: "이서연 선생님", initials: "이" },
  },
  admin: {
    home: "/admin",
    nav: [
      { href: "/admin", label: "대시보드", icon: "dashboard", tab: "현황" },
      { href: "/admin/criteria", label: "인증 기준", icon: "tune", tab: "기준" },
      { href: "/admin/promotion", label: "진급·졸업", icon: "school", tab: "진급" },
      { href: "/admin/users", label: "사용자·명단", icon: "manage_accounts", tab: "사용자" },
      { href: "/admin/points", label: "상벌점 관리", icon: "stars" },
      { href: "/admin/volunteer", label: "봉사시간 관리", icon: "volunteer_activism" },
      { href: "/admin/import", label: "일괄 등록", icon: "upload_file" },
      { href: "/admin/audit", label: "감사 로그", icon: "history" },
      { href: "/admin/ai", label: "AI 분석", icon: "smart_toy" },
    ],
    cta: { label: "학년도 생성", icon: "add_circle", dialog: "year-create" },
    primaryCtaPaths: ["/admin", "/admin/ai", "/admin/mypage"],
    scope: "관리자",
    user: { name: "관리자", initials: "관" },
  },
};

/** 주소가 어느 역할의 화면인지 찾는다. */
export function findRole(pathname: string) {
  return (Object.keys(roles) as Role[]).find(
    (role) => pathname === roles[role].home || pathname.startsWith(`${roles[role].home}/`),
  );
}

/** 역할 홈은 정확히 일치할 때만, 나머지는 하위 경로까지 현재 메뉴로 본다. */
export function isCurrentNav(href: string, pathname: string, home: string) {
  return href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`);
}
