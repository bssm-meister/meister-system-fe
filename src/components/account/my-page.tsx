import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { DialogId } from "@/components/dialogs/registry";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import { accounts } from "@/lib/accounts";
import { roles, type Role } from "@/lib/roles";

const noticeTones = {
  info: "bg-info-container text-info",
  error: "bg-error-container text-error",
  success: "bg-success-container text-success",
  warning: "bg-warning-container text-warning",
};

const card =
  "bg-surface-container-lowest rounded-md lg:rounded-lg p-gutter-md lg:p-gutter-lg flex flex-col max-lg:border max-lg:border-outline-variant/60";

export function MyPage({ role }: { role: Role }) {
  const { user } = roles[role];
  const { username, email, passwordChangedAt, chips, affiliation, notices } = accounts[role];

  return (
    <main className="flex-1 min-w-0 px-mobile-margin py-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-md lg:gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <nav
          aria-label="경로"
          className="flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant max-lg:hidden"
        >
          <span>{chips[0]}</span>
          <span aria-hidden="true">›</span>
          <span className="text-on-surface">마이페이지</span>
        </nav>
        <h1 className="font-headline text-display-md-mobile lg:text-headline-lg text-on-surface">
          마이페이지
        </h1>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md lg:gap-gutter-lg items-start">
        <section
          aria-label="내 계정 정보"
          className={cn(card, "lg:col-span-7 gap-gutter-md lg:gap-gutter-lg")}
        >
          <header className="flex items-center gap-gutter-md pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/40">
            <div
              aria-hidden="true"
              className="w-14 h-14 lg:w-16 lg:h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-md shrink-0"
            >
              {user.initials}
            </div>
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h2 className="font-headline text-title-lg lg:text-headline-md text-on-surface">
                {user.name}
              </h2>
              <div className="flex flex-wrap items-center gap-gutter-xs tabular-nums">
                {chips.map((chip, index) => (
                  <Badge key={chip} tone={index === 0 ? "serenity" : "plain"}>
                    {chip}
                  </Badge>
                ))}
              </div>
            </div>
          </header>
          <dl className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
            <Row label="아이디" value={username} />
            <Row
              label="이메일"
              value={email}
              action={{ label: "이메일 변경", dialog: "email-change" }}
            />
            <Row
              label="비밀번호"
              value={`마지막 변경 ${passwordChangedAt}`}
              action={{ label: "비밀번호 변경", dialog: "password-change" }}
            />
            {affiliation ? <Row {...affiliation} /> : null}
          </dl>
        </section>
        <section
          aria-labelledby="notices-title"
          className={cn(card, "lg:col-span-5 gap-gutter-sm lg:gap-gutter-md")}
        >
          <header className="flex items-center justify-between gap-gutter-sm pb-gutter-xs lg:pb-gutter-sm border-b border-outline-variant/40">
            <h2
              id="notices-title"
              className="font-title text-title-md lg:text-title-lg text-on-surface"
            >
              최근 알림
            </h2>
            <span className="inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-error text-on-error font-label text-label-md leading-none! tabular-nums">
              {notices.length}
              <span className="sr-only">건</span>
            </span>
          </header>
          <ul className="divide-y divide-outline-variant/40 *:first:pt-0 *:last:pb-0">
            {notices.map(({ icon, tone, title, time, text }) => (
              <li
                key={title}
                className="py-gutter-sm lg:py-gutter-md flex items-start gap-gutter-sm"
              >
                <div
                  className={cn(
                    "w-9 h-9 rounded-sm lg:rounded-md flex items-center justify-center shrink-0 mt-0.5",
                    noticeTones[tone],
                  )}
                >
                  <Icon name={icon} className="text-[18px]" />
                </div>
                <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-title text-label-lg lg:text-title-md text-on-surface">
                      {title}
                    </span>
                    <span className="font-label text-label-md text-on-surface-variant tabular-nums shrink-0">
                      {time}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant text-pretty tabular-nums">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

function Row({
  label,
  value,
  action,
}: {
  label: string;
  value: string;
  action?: { label: string; dialog: DialogId };
}) {
  return (
    <div className="py-gutter-sm lg:py-gutter-md flex items-center justify-between gap-gutter-sm">
      <div
        className={cn(
          "min-w-0 flex-1 flex lg:flex-row lg:items-center lg:justify-start lg:gap-gutter-md",
          action ? "flex-col" : "items-center justify-between gap-gutter-sm",
        )}
      >
        <dt className="font-label text-label-md text-on-surface-variant lg:w-28 shrink-0">
          {label}
        </dt>
        <dd className="font-body text-body-md text-on-surface tabular-nums truncate">{value}</dd>
      </div>
      {action ? (
        <Button
          variant="text"
          size="sm"
          dialog={action.dialog}
          className="shrink-0 max-lg:rounded-full lg:px-gutter-md"
        >
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
