import type { Metadata } from "next";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { Icon } from "@/components/ui/icon";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "사용자·명단" };

const columns = [
  { caption: "아이디" },
  { caption: "이름" },
  { caption: "역할·직책" },
  { caption: "이메일" },
  { caption: "상태" },
  { caption: "최근 로그인" },
];

const rows: Array<{
  loginId: string;
  loginIdClass: string;
  name: string;
  role: string;
  roleTone: BadgeTone;
  email: string;
  status: string;
  statusTone: BadgeTone;
  lastLogin: string;
  className: string;
  ariaSelected?: boolean;
}> = [
  {
    loginId: "t_lsy",
    loginIdClass: "text-primary",
    name: "이서연",
    role: "교사·정담임",
    roleTone: "serenity",
    email: "lsy@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.24 09:12",
    className: "bg-primary-soft/60 hover:bg-primary-soft/80",
    ariaSelected: true,
  },
  {
    loginId: "t_khs",
    loginIdClass: "text-on-surface-variant",
    name: "김현수",
    role: "교사·부담임",
    roleTone: "serenity",
    email: "khs@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.23 17:40",
    className: "hover:bg-surface-container-low/40",
  },
  {
    loginId: "t_cyn",
    loginIdClass: "text-on-surface-variant",
    name: "최유나",
    role: "교사·일반교사",
    roleTone: "plain",
    email: "cyn@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.22 14:05",
    className: "hover:bg-surface-container-low/40",
  },
  {
    loginId: "t_kdh",
    loginIdClass: "text-on-surface-variant",
    name: "김도현",
    role: "교사·일반교사",
    roleTone: "plain",
    email: "kdh@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.21 11:30",
    className: "hover:bg-surface-container-low/40",
  },
  {
    loginId: "minjun26",
    loginIdClass: "text-on-surface-variant",
    name: "김민준",
    role: "학생",
    roleTone: "primary",
    email: "minjun26@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.24 08:45",
    className: "hover:bg-surface-container-low/40",
  },
  {
    loginId: "seoyeon26",
    loginIdClass: "text-on-surface-variant",
    name: "김서연",
    role: "학생",
    roleTone: "primary",
    email: "seoyeon26@bssm.hs.kr",
    status: "활성",
    statusTone: "success",
    lastLogin: "2026.11.23 20:15",
    className: "hover:bg-surface-container-low/40",
  },
  {
    loginId: "woojin26",
    loginIdClass: "text-on-surface-variant",
    name: "정우진",
    role: "학생",
    roleTone: "primary",
    email: "woojin26@bssm.hs.kr",
    status: "휴면",
    statusTone: "warning",
    lastLogin: "2026.11.18 16:20",
    className: "hover:bg-surface-container-low/40",
  },
];

const accountMeta: Array<{
  caption: string;
  content: React.ReactNode;
  className?: string;
  className2?: string;
}> = [
  {
    caption: "담당 학급",
    content: "2학년 1반",
    className: "font-title text-title-md text-on-surface",
    className2: "first:pt-0",
  },
  {
    caption: "이메일",
    content: "lsy@bssm.hs.kr",
    className: "font-body text-body-sm text-on-surface",
  },
  {
    caption: "상태",
    content: (
      <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-success-container text-on-success-container font-label text-label-md">
        활성
      </span>
    ),
  },
  {
    caption: "최근 로그인",
    content: "2026.11.24 09:12",
    className: "font-body text-body-sm text-on-surface-variant tabular-nums",
    className2: "last:pb-0",
  },
];

export default function AdminUsersPage() {
  return (
    <main className="flex-1 min-w-0 p-gutter-lg flex flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant"
        >
          <span>관리자</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">사용자·명단</span>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <h1 className="font-headline text-headline-lg text-on-surface">사용자·명단</h1>
            <SegmentedTabs
              label="사용자 명단 분류"
              size="sm"
              items={[
                { label: "가입 계정 312" },
                { label: "학생 명단 288" },
                { label: "교사 명단 41" },
                { label: "초대 코드" },
              ]}
            />
          </div>
          <Button variant="primary" size="md" dialog="invite-code" className="gap-gutter-xs">
            <Icon name="person_add" className="text-[18px]" />
            개별 등록
          </Button>
        </div>
      </div>
      <div className="flex items-start gap-gutter-md">
        <div className="flex-1 min-w-0">
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className="px-gutter-sm py-gutter-sm font-label text-label-md text-on-surface-variant whitespace-nowrap"
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {rows.map((item) => (
                  <tr
                    key={item.loginId}
                    className={cn(
                      "cursor-pointer transition-colors duration-state-change",
                      item.className,
                    )}
                    aria-selected={item.ariaSelected}
                  >
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <code className={cn("font-mono text-label-md", item.loginIdClass)}>
                        {item.loginId}
                      </code>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-title text-title-md text-on-surface">{item.name}</span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={item.roleTone}>{item.role}</Badge>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-md text-on-surface-variant">
                        {item.email}
                      </span>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                    <td className="px-gutter-sm py-gutter-sm whitespace-nowrap">
                      <span className="font-body text-body-md text-on-surface-variant tabular-nums">
                        {item.lastLogin}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <aside
          aria-label="선택한 사용자 상세"
          className="w-[288px] xl:w-[340px] shrink-0 bg-surface-container-lowest rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-10 h-10 rounded-full bg-serenity/40 text-on-serenity flex items-center justify-center font-title text-title-md shrink-0">
                이
              </div>
              <div className="flex flex-col">
                <h2 className="font-headline text-headline-md text-on-surface">이서연</h2>
                <code className="font-mono text-label-md text-on-surface-variant">t_lsy</code>
              </div>
            </div>
            <Badge tone="serenity" className="whitespace-nowrap">
              교사·정담임
            </Badge>
          </div>
          <dl className="bg-surface-container-low rounded-md p-gutter-md divide-y divide-outline-variant/40">
            {accountMeta.map((item) => (
              <div
                key={item.caption}
                className={cn(
                  "py-gutter-xs flex items-center justify-between gap-gutter-sm",
                  item.className2,
                )}
              >
                <dt className="font-label text-label-md text-on-surface-variant">{item.caption}</dt>
                <dd className={item.className}>{item.content}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">위임 권한</span>
              <DialogButton
                dialog="roles-edit"
                className="font-label text-label-md text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
              >
                변경
              </DialogButton>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <Badge tone="primary">실적 Excel 업로드</Badge>
              <Badge tone="primary">인증위원회 심의</Badge>
            </div>
          </div>
          <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-col gap-gutter-xs">
            <Button
              variant="secondary"
              size="compact"
              dialog="password-reset"
              className="w-full gap-gutter-xs"
            >
              <Icon name="lock_reset" className="text-[18px] text-primary" />
              비밀번호 초기화
            </Button>
            <DialogButton
              dialog="permanent-delete"
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-9 rounded-md text-error hover:bg-error-container/50 font-label transition-colors duration-state-change"
            >
              <Icon name="delete" className="text-[18px]" />
              <span className="font-label text-label-lg">계정 삭제 (Soft Delete)</span>
            </DialogButton>
          </div>
        </aside>
      </div>
    </main>
  );
}
