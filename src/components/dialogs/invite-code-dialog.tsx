"use client";

import { useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { adminApi, ApiError } from "@/lib/api";

type IssuedCode = {
  code: string;
  role: string;
  expires_at: string;
};

const ROLES = ["student", "teacher"] as const;

export default function InviteCodeDialog() {
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [count, setCount] = useState("1");
  const [expiresDays, setExpiresDays] = useState("14");
  const [memo, setMemo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedCode[]>([]);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const parsedCount = Number(count);
    const parsedDays = Number(expiresDays);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 200) {
      setErrorMessage("발급 개수는 1~200 사이의 정수로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      setErrorMessage("유효 기간은 1~365일 사이의 정수로 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setCopied(false);

    try {
      const res = (await adminApi.createInvitation({
        role,
        count: parsedCount,
        expires_days: parsedDays,
        memo: memo.trim() || null,
      })) as unknown;
      // BE는 list[Issued] 배열을 반환한다.
      const list = Array.isArray(res) ? (res as IssuedCode[]) : res ? [res as IssuedCode] : [];
      setIssued(list);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "초대 코드 발급에 실패했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCopy() {
    if (issued.length === 0) return;
    try {
      await navigator.clipboard.writeText(issued.map((item) => item.code).join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMessage("클립보드 복사에 실패했습니다.");
    }
  }

  function handleDownloadCsv() {
    if (issued.length === 0) return;
    const rows = [
      ["code", "role", "expires_at"].join(","),
      ...issued.map((item) => [item.code, item.role, item.expires_at].join(",")),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `invitations-${role}-${issued.length}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DialogFrame
      labelledBy="invite-codes-title"
      describedBy="invite-codes-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="invite-codes-title"
        title="초대 코드 발급"
        descriptionId="invite-codes-desc"
        description="신규 학생 또는 교사 계정을 위한 1회용 가입 코드를 생성합니다"
      />
      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" aria-busy={isSubmitting}>
        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
        ) : null}
        <fieldset disabled={isSubmitting} className="flex flex-col gap-gutter-md">
          <SegmentedControl
            label="초대 대상"
            size="lg"
            items={[{ label: "학생" }, { label: "교사" }]}
            defaultIndex={0}
            onChange={(index) => setRole(ROLES[index])}
          />
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <label htmlFor="invite-count" className="font-label text-label-md text-on-surface">
                  발급 개수
                </label>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  최대 200개
                </span>
              </div>
              <input
                id="invite-count"
                type="number"
                min={1}
                max={200}
                value={count}
                onChange={(e) => {
                  setCount(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="invite-expiry" className="font-label text-label-md text-on-surface">
                유효 기간 (일)
              </label>
              <input
                id="invite-expiry"
                type="number"
                min={1}
                max={365}
                value={expiresDays}
                onChange={(e) => {
                  setExpiresDays(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                required
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="invite-memo" className="font-label text-label-md text-on-surface">
              메모
            </label>
            <input
              id="invite-memo"
              type="text"
              maxLength={255}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 2026학년도 신입생 1차 일괄 초대"
              className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </fieldset>

        {issued.length > 0 ? (
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-title text-label-lg text-on-surface tabular-nums">
                발급 완료 ({issued.length}건)
              </span>
              <div className="flex items-center gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-gutter-xs text-primary font-label hover:underline whitespace-nowrap"
                >
                  <Icon name={copied ? "check" : "content_copy"} className="text-[16px]" />
                  <span className="font-label text-label-md">{copied ? "복사됨" : "전체 복사"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-gutter-xs text-primary font-label hover:underline whitespace-nowrap"
                >
                  <Icon name="download" className="text-[16px]" />
                  <span className="font-label text-label-md">CSV 받기</span>
                </button>
              </div>
            </div>
            <ul className="max-h-40 overflow-y-auto divide-y divide-outline-variant/30 font-mono text-mono-sm text-on-surface tabular-nums">
              {issued.map((item) => (
                <li key={item.code} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="select-all">{item.code}</span>
                  <span className="font-label text-label-md text-on-surface-variant shrink-0">
                    {item.role}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            닫기
          </Button>
          <Button
            variant="primary"
            size="md"
            pill
            type="submit"
            disabled={isSubmitting}
            className="gap-gutter-sm"
          >
            <Icon name="confirmation_number" className="text-[18px]" />
            {isSubmitting ? "발급 중..." : "발급"}
          </Button>
        </DialogFooter>
      </form>
    </DialogFrame>
  );
}
