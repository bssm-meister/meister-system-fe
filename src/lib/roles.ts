import type { DialogId } from "@/components/dialogs/registry";

export type Role = "student" | "teacher" | "admin";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** 모바일 하단 탭에 쓰는 짧은 이름. 없으면 '더보기' 시트에 들어간다. */
  tab?: string;
};

export type RoleConfig = {
  home: string;
  nav: NavItem[];
  /** 사이드바 맨 위에 두는 주요 작업 */
  cta?: { label: string; icon: string; dialog: DialogId };
  /** '더보기' 시트에서 바로 여는 작업 */
  shortcuts?: Array<{ label: string; icon: string; dialog: DialogId }>;
  /** 모바일 상단바에 뒤로 가기를 보이는 하위 화면 */
  detail?: { parent: string; title: string };
};

export const roles: Record<Role, RoleConfig> = {
  student: {
    home: "/student",
    nav: [
      { href: "/student", label: "내 현황", icon: "dashboard", tab: "내 현황" },
      { href: "/student/criteria", label: "인증 기준", icon: "menu_book" },
      { href: "/student/evidence", label: "증빙 내역", icon: "fact_check", tab: "증빙" },
      { href: "/student/volunteer", label: "봉사시간", icon: "volunteer_activism", tab: "봉사" },
      { href: "/student/points", label: "상벌점", icon: "stars", tab: "상벌점" },
      { href: "/student/ai", label: "AI 인증 코치", icon: "smart_toy" },
    ],
    cta: { label: "증빙 제출", icon: "upload_file", dialog: "evidence-submit" },
  },
  teacher: {
    home: "/teacher",
    nav: [
      { href: "/teacher", label: "대시보드", icon: "dashboard", tab: "대시보드" },
      { href: "/teacher/evidence", label: "증빙 심사", icon: "fact_check", tab: "심사" },
      { href: "/teacher/volunteer", label: "봉사시간", icon: "volunteer_activism" },
      { href: "/teacher/students", label: "담당 학생", icon: "groups", tab: "학생" },
      { href: "/teacher/points", label: "상벌점 관리", icon: "stars", tab: "상벌점" },
      { href: "/teacher/attendance", label: "출결 관리", icon: "event_available" },
      { href: "/teacher/grades", label: "성적·실적 등록", icon: "grading" },
      { href: "/teacher/criteria", label: "인증 기준", icon: "menu_book" },
      { href: "/teacher/ai", label: "AI 교사 도우미", icon: "smart_toy" },
    ],
    cta: { label: "실적 등록", icon: "add_circle", dialog: "record-register" },
    shortcuts: [{ label: "임시 항목 만들기", icon: "add_task", dialog: "temp-item-create" }],
    detail: { parent: "/teacher/students", title: "학생 상세" },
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
      { href: "/admin/attendance", label: "출결 등록", icon: "event_available" },
      { href: "/admin/grades", label: "성적", icon: "grading" },
      { href: "/admin/audit", label: "감사 로그", icon: "history" },
      { href: "/admin/ai", label: "AI 분석", icon: "smart_toy" },
    ],
  },
};

/** 주소가 어느 역할의 화면인지 찾는다. */
export function findRole(pathname: string) {
  return (Object.keys(roles) as Role[]).find(
    (role) => pathname === roles[role].home || pathname.startsWith(`${roles[role].home}/`),
  );
}

/** 그 역할이 볼 수 있는 화면. 메뉴에 없는 마이페이지와 도움말도 들어 있다. */
export function screensOf(role: Role): Array<{ href: string; label: string }> {
  const { home, nav } = roles[role];
  return [
    ...nav.map(({ href, label }) => ({ href, label })),
    { href: `${home}/mypage`, label: "마이페이지" },
    { href: `${home}/help`, label: "도움말" },
  ];
}

/** 주소를 화면 이름으로 바꾼다. 아는 화면이 아니면 주소를 그대로 둔다. */
export function screenLabel(pathname: string): string {
  const role = findRole(pathname);
  if (!role) return pathname;
  const screen = screensOf(role).find(({ href }) =>
    isCurrentNav(href, pathname, roles[role].home),
  );
  return screen?.label ?? pathname;
}

/**
 * 문의를 쓸 때 미리 골라 둘 화면.
 * 도움말과 마이페이지는 문의하려고 들른 곳일 수 있어 비워 둔다.
 */
export function inquiryScreen(role: Role, pathname: string): string {
  const { home, nav } = roles[role];
  return nav.find(({ href }) => isCurrentNav(href, pathname, home))?.href ?? "";
}

/** 역할 홈은 정확히 일치할 때만, 나머지는 하위 경로까지 현재 메뉴로 본다. */
export function isCurrentNav(href: string, pathname: string, home: string) {
  return href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`);
}
