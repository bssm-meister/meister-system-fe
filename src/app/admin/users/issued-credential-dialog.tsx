"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type IssuedCredentialDialogProps = {
  title: string;
  /** 비밀번호와 함께 전달할 정보. 값이 없는 줄은 보이지 않는다. */
  fields: Array<{ label: string; value?: string | null }>;
  passwordLabel: string;
  password: string;
  /** 안내 이메일을 보냈는지처럼 덧붙일 말 */
  note?: string;
  onClose: () => void;
};

/** 한 번만 보여 주는 비밀번호. 복사하지 않고 닫으려 하면 한 번 더 묻는다. */
export function IssuedCredentialDialog({
  title,
  fields,
  passwordLabel,
  password,
  note,
  onClose,
}: IssuedCredentialDialogProps) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const rows = fields.filter((field) => field.value);

  function requestClose() {
    if (
      !copied &&
      !window.confirm(
        `${passwordLabel}를 복사하지 않았습니다. 이 창을 닫으면 다시 볼 수 없습니다. 닫을까요?`,
      )
    ) {
      return;
    }
    onClose();
  }

  async function handleCopy() {
    const lines = [...rows, { label: passwordLabel, value: password }];
    try {
      await navigator.clipboard.writeText(
        lines.map(({ label, value }) => `${label}: ${value}`).join("\n"),
      );
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  }

  return (
    <DialogFrame
      labelledBy="issued-credential-title"
      describedBy="issued-credential-desc"
      role="alertdialog"
      onClose={requestClose}
      className="max-w-[480px]"
    >
      <DialogHeader
        titleId="issued-credential-title"
        title={title}
        icon="check_circle"
        tone="success"
      />
      <div
        id="issued-credential-desc"
        className="rounded-md bg-warning-container/70 text-on-warning-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
      >
        <Icon name="warning" className="text-[18px] shrink-0 mt-0.5" />
        <p className="font-body text-body-sm text-pretty">
          이 창을 닫으면 {passwordLabel}를 다시 볼 수 없습니다. 복사해 본인에게 직접 전달하세요. 첫
          로그인 때 새 비밀번호로 바꿔야 합니다.
        </p>
      </div>
      <dl className="rounded-md bg-surface-container-lowest border border-outline-variant/60 p-gutter-md flex flex-col gap-gutter-sm">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-gutter-md">
            <dt className="font-label text-label-md text-on-surface-variant shrink-0">{label}</dt>
            <dd className="font-body text-body-md text-on-surface text-right break-all select-all">
              {value}
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant/40">
          <dt className="font-label text-label-md text-on-surface-variant shrink-0">
            {passwordLabel}
          </dt>
          <dd className="font-mono text-title-md text-primary text-right break-all select-all">
            {password}
          </dd>
        </div>
      </dl>
      {note ? (
        <p className="font-body text-body-sm text-on-surface-variant text-pretty">{note}</p>
      ) : null}
      {copyFailed ? (
        <p role="alert" className="font-body text-body-sm text-error">
          복사하지 못했습니다. 위 내용을 직접 선택해 복사해 주세요.
        </p>
      ) : null}
      <DialogFooter>
        <Button variant="secondary" size="md" pill closesDialog>
          닫기
        </Button>
        <Button
          variant="primary"
          size="md"
          pill
          onClick={() => void handleCopy()}
          className="gap-gutter-xs"
        >
          <Icon name={copied ? "check" : "content_copy"} className="text-[18px]" />
          <span aria-live="polite">{copied ? "복사했습니다" : "복사"}</span>
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}
