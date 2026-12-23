"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { roleTone, type Account } from "@/lib/user-account";

const example: Account = {
  loginId: "minjun26",
  name: "김민준",
  studentId: "2107",
  kind: "학생",
  classroom: "2학년 1반",
  email: "s20250107@bssm.hs.kr",
  status: "활성",
  lastLogin: "2026.11.24 08:45",
};

export default function PasswordResetDialog() {
  const account = useDialogData(example);
  const { name, studentId, loginId, kind, classroom, email } = account;

  return (
    <DialogFrame
      labelledBy="pw-reset-title"
      describedBy="pw-reset-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="pw-reset-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            관리자 비밀번호 초기화
          </h1>
          <p
            id="pw-reset-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            선택한 사용자의 비밀번호를 임시 비밀번호로 초기화합니다
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
              {name[0]}
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-gutter-xs">
                <span className="font-title text-title-md text-on-surface">{name}</span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  {studentId ?? loginId}
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant">
                {[classroom, email].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>
          <Badge tone={kind === "학생" ? "serenity" : roleTone(account)}>{kind}</Badge>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">발급될 임시 비밀번호</span>
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 px-gutter-md py-gutter-sm min-h-12 flex items-center justify-between gap-gutter-md">
            <code className="font-mono text-title-md text-on-surface tracking-wide tabular-nums select-all">
              Tmp-8kQ2-x7
            </code>
            <button
              type="button"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-9 rounded-full bg-primary-soft text-on-primary-soft font-label hover:bg-serenity/30 transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
            >
              <Icon name="content_copy" className="text-[16px]" />
              <span className="font-label text-label-md">복사</span>
            </button>
          </div>
        </div>
        <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-pretty">
            첫 로그인 시 강제 변경이 자동으로 켜집니다
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="lock_reset" className="text-[18px]" />
            초기화
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}
