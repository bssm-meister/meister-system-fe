"use client";

import { useState } from "react";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  adminApi,
  ApiError,
  type DelegatedPermission,
} from "@/lib/api";
import type { AdminAccount } from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import { formatKstDate } from "@/lib/certification";
import {
  accountRoleLabel,
  accountRoleTone,
  DELEGATION_LABELS,
  formatAccountClassroom,
} from "./accounts";

type AccountDetailProps = {
  account: AdminAccount;
  onUpdated: () => void;
  ref: React.Ref<HTMLElement>;
};

export function AccountDetail({ account, onUpdated, ref }: AccountDetailProps) {
  const { open } = useDialog();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const isTeacher = account.role === "teacher";
  const isStudent = account.role === "student";
  const classroom = formatAccountClassroom(account);
  const isHomeroomPosition = account.position === "정담임" || account.position === "부담임";
  const autoPermissions = isHomeroomPosition
    ? (Object.keys(DELEGATION_LABELS) as DelegatedPermission[])
    : [];
  const permissions: DelegatedPermission[] = isTeacher ? autoPermissions : (account.delegated_permissions ?? []);

  function editRoles() {
    open("roles-edit", {
      data: {
        uuid: account.uuid,
        loginId: account.id,
        name: account.name,
        email: account.email,
        position: account.position ?? "일반교사",
        grade: account.grade,
        class_no: account.class_no,
        onSaved: onUpdated,
      },
    });
  }

  function editStudentPlacement() {
    open("student-placement", {
      data: {
        uuid: account.uuid,
        loginId: account.id,
        name: account.name,
        email: account.email,
        grade: account.grade,
        class_no: account.class_no,
        number: account.number,
        onSaved: onUpdated,
      },
    });
  }

  function softDelete() {
    open("permanent-delete", {
      data: {
        mode: "soft-delete",
        account: { uuid: account.uuid, id: account.id, name: account.name },
        onSaved: onUpdated,
      },
    });
  }

  function resetPassword() {
    open("password-reset", {
      data: {
        uuid: account.uuid,
        loginId: account.id,
        name: account.name,
        email: account.email,
        onSaved: onUpdated,
      },
    });
  }

  async function handleRestore() {
    if (isBusy) return;
    setIsBusy(true);
    setActionError(null);
    try {
      await adminApi.restoreUser(account.uuid);
      onUpdated();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "계정을 다시 사용하게 하지 못했습니다.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <aside
      ref={ref}
      aria-label="선택한 사용자 상세"
      className="lg:w-[288px] xl:w-[340px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-sm lg:gap-gutter-md max-lg:scroll-mt-[72px]"
    >
      <div className="flex items-center lg:items-start justify-between gap-gutter-sm max-lg:pb-gutter-xs max-lg:border-b border-outline-variant/40">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-10 h-10 rounded-full bg-serenity/40 text-on-serenity-soft flex items-center justify-center font-title text-title-md shrink-0">
            {account.name[0] ?? "?"}
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface truncate">
              {account.name}
            </h2>
            <span className="font-label lg:font-mono text-label-md text-on-surface-variant truncate">
              {account.id}
            </span>
          </div>
        </div>
        <Badge tone={accountRoleTone(account)} className="whitespace-nowrap shrink-0">
          {accountRoleLabel(account)}
        </Badge>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-sm py-gutter-xs font-body text-body-sm text-error"
        >
          {actionError}
        </div>
      ) : null}

      <dl className="lg:bg-surface-container-low rounded-md lg:p-gutter-md flex flex-col divide-y divide-outline-variant/30">
        <Row label={isTeacher ? "담당 학급" : "소속 학급"}>
          <span className={cn("font-body text-body-sm", !classroom && "text-on-surface-variant")}>
            {classroom ?? "없음"}
          </span>
        </Row>
        <Row label="이메일">
          <span className="font-body text-body-sm break-all">{account.email ?? "없음"}</span>
        </Row>
        <Row label="상태">
          <Badge tone={account.is_deleted ? "neutral" : "success"} className="py-0.5!">
            {account.is_deleted ? "비활성" : "사용 중"}
          </Badge>
        </Row>
        <Row label="첫 비밀번호 변경">
          <span className="font-body text-body-sm">
            {account.must_change_password ? "아직 안 함" : "완료"}
          </span>
        </Row>
        <Row label="생성일">
          <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
            {formatKstDate(account.created_at)}
          </span>
        </Row>
      </dl>

      {isTeacher ? (
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-md text-on-surface-variant">자동 적용 권한</span>
            {isHomeroomPosition ? (
              <span className="font-label text-label-sm text-on-surface-variant">
                직책에 따라 자동 적용
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {permissions.length > 0 ? (
              permissions.map((perm) => (
                <Badge key={perm} tone="primary" size="sm">
                  {DELEGATION_LABELS[perm] ?? "기타 권한"}
                </Badge>
              ))
            ) : (
              <span className="font-body text-body-sm text-on-surface-variant">
                일반교사는 자동 적용되는 담임 권한이 없습니다.
              </span>
            )}
          </div>
        </div>
      ) : null}

      <div className="pt-gutter-sm border-t border-outline-variant/40 flex flex-col gap-gutter-xs">
        {account.is_deleted ? (
          <Button
            variant="primary"
            size="compact"
            disabled={isBusy}
            onClick={() => void handleRestore()}
            className="w-full gap-gutter-xs"
          >
            <Icon name="restore" className="text-[18px]" />
            {isBusy ? "처리 중..." : "다시 사용하게 하기"}
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="compact"
              onClick={resetPassword}
              className="w-full gap-gutter-xs"
            >
              <Icon name="lock_reset" className="text-[18px] text-primary" />
              비밀번호 초기화
            </Button>
            {isTeacher ? (
              <Button
                variant="secondary"
                size="compact"
                onClick={editRoles}
                className="w-full gap-gutter-xs"
              >
                <Icon name="admin_panel_settings" className="text-[18px] text-primary" />
                직책·담임 학급 바꾸기
              </Button>
            ) : null}
            {isStudent ? (
              <Button
                variant="secondary"
                size="compact"
                onClick={editStudentPlacement}
                className="w-full gap-gutter-xs"
              >
                <Icon name="edit_note" className="text-[18px] text-primary" />
                학반번호 바꾸기
              </Button>
            ) : null}
            <Button
              variant="dangerText"
              size="compact"
              onClick={softDelete}
              className="w-full gap-gutter-xs"
            >
              <Icon name="person_off" className="text-[18px]" />
              계정 비활성화
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-gutter-xs flex items-center justify-between gap-gutter-sm">
      <dt className="font-label text-label-md text-on-surface-variant shrink-0">{label}</dt>
      <dd className="text-on-surface text-right">{children}</dd>
    </div>
  );
}
