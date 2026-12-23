"use client";

import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { roleLabel, roleTone, statusTone, type Account } from "@/lib/user-account";
import { cn } from "@/lib/cn";

type AccountDetailProps = { account: Account; ref: React.Ref<HTMLElement> };

export function AccountDetail({ account, ref }: AccountDetailProps) {
  const { open } = useDialog();
  const { name, loginId, kind, classroom, email, status, lastLogin, delegations } = account;
  const isTeacher = kind === "교사";
  const resetPassword = () => open("password-reset", { data: account });
  const editRoles = () => open("roles-edit", { data: account });

  return (
    <aside
      ref={ref}
      aria-label="선택한 사용자 상세"
      className="lg:w-[288px] xl:w-[340px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm lg:gap-gutter-md max-lg:scroll-mt-[72px]"
    >
      <div className="flex items-center lg:items-start justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-10 h-10 rounded-full bg-serenity/40 text-on-serenity dark:text-serenity flex items-center justify-center font-title text-title-md shrink-0">
            {name[0]}
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
              {name}
            </h2>
            <span className="font-label lg:font-mono text-label-md text-on-surface-variant">
              {loginId}
              <span className="lg:hidden"> · {roleLabel(account)}</span>
            </span>
          </div>
        </div>
        <Badge tone={statusTone[status]} size="sm" className="lg:hidden">
          {status}
        </Badge>
        <Badge tone={roleTone(account)} className="whitespace-nowrap max-lg:hidden">
          {roleLabel(account)}
        </Badge>
      </div>
      <dl className="lg:bg-surface-container-low rounded-md lg:p-gutter-md flex flex-col max-lg:divide-y divide-outline-variant/30">
        <Row label={isTeacher ? "담당 학급" : "소속 학급"} className="max-lg:order-2 first:pt-0">
          <span
            className={cn(
              "font-body text-body-md lg:font-title lg:text-title-md",
              !classroom && "text-on-surface-variant",
            )}
          >
            {classroom ?? "없음"}
          </span>
        </Row>
        <Row label="이메일" className="max-lg:order-1 lg:border-t">
          <span className="font-body text-body-md lg:text-body-sm">{email}</span>
        </Row>
        <Row label="상태" className="max-lg:hidden lg:border-t">
          <Badge tone={statusTone[status]} className="py-0.5!">
            {status}
          </Badge>
        </Row>
        <Row label="최근 로그인" className="max-lg:order-3 lg:border-t last:pb-0">
          <span className="font-body text-body-md lg:text-body-sm lg:text-on-surface-variant tabular-nums">
            {lastLogin}
          </span>
        </Row>
      </dl>
      {isTeacher ? (
        <div className="flex flex-col gap-gutter-xs max-lg:hidden">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">위임 권한</span>
            <button
              type="button"
              onClick={editRoles}
              className="font-label text-label-md text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
            >
              변경
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {delegations?.map((delegation) => (
              <Badge key={delegation} tone="primary">
                {delegation}
              </Badge>
            )) ?? (
              <span className="font-body text-body-sm text-on-surface-variant">
                위임한 권한이 없습니다.
              </span>
            )}
          </div>
        </div>
      ) : null}
      <div className="max-lg:hidden pt-gutter-sm border-t border-outline-variant/40 flex flex-col gap-gutter-xs">
        <Button
          variant="secondary"
          size="compact"
          onClick={resetPassword}
          className="w-full gap-gutter-xs"
        >
          <Icon name="lock_reset" className="text-[18px] text-primary" />
          비밀번호 초기화
        </Button>
        <Button
          variant="dangerText"
          size="compact"
          dialog="permanent-delete"
          className="w-full gap-gutter-xs"
        >
          <Icon name="delete" className="text-[18px]" />
          계정 삭제 (Soft Delete)
        </Button>
      </div>
      <div className={cn("lg:hidden grid gap-gutter-sm pt-gutter-xs", isTeacher && "grid-cols-2")}>
        <Button
          variant="secondary"
          size="compact"
          label="md"
          onClick={resetPassword}
          className="rounded-sm!"
        >
          비밀번호 초기화
        </Button>
        {isTeacher ? (
          <Button
            variant="neutral"
            size="compact"
            label="md"
            onClick={editRoles}
            className="rounded-sm!"
          >
            직책·권한 편집
          </Button>
        ) : null}
      </div>
    </aside>
  );
}

function Row({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "py-gutter-xs flex items-center justify-between gap-gutter-sm border-outline-variant/40",
        className,
      )}
    >
      <dt className="font-label text-label-md text-on-surface-variant">{label}</dt>
      <dd className="text-on-surface">{children}</dd>
    </div>
  );
}
