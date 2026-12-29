"use client";

import { useCallback, useEffect, useState } from "react";
import { formatKstDateTime } from "@/lib/certification";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { EmptyRow } from "@/components/ui/table-rows";
import { adminApi, ApiError, type PageMetadata } from "@/lib/api";
import type { InvitationInfo, IssuedInvitation } from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { Pagination } from "@/components/ui/pagination";

type LoadedInvitations = {
  page: number;
  items: InvitationInfo[];
  totalPages: number;
  error: string | null;
};

const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";
const inputClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface tabular-nums";

function roleName(role: string): string {
  return role === "teacher" ? "교사" : "학생";
}

function invitationStatus(invitation: InvitationInfo): { label: string; tone: BadgeTone } {
  if (invitation.used_count >= invitation.max_uses) return { label: "사용 완료", tone: "neutral" };
  if (invitation.is_expired) return { label: "기간 지남", tone: "neutral" };
  return { label: "사용 가능", tone: "success" };
}

export function InvitationPanel() {
  const { open } = useDialog();
  const begin = useLatestRequest();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<LoadedInvitations | null>(null);

  const [role, setRole] = useState<"student" | "teacher">("student");
  const [count, setCount] = useState("10");
  const [days, setDays] = useState("14");
  const [memo, setMemo] = useState("");
  const [issued, setIssued] = useState<IssuedInvitation[]>([]);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const isCurrent = begin();
    try {
      const res = await adminApi.listInvitations({ page, size: 20 });
      if (!isCurrent()) return;
      const items = res.data ?? [];
      const totalPages = (res.metadata as PageMetadata | null)?.total_pages ?? 1;
      // 마지막 페이지의 코드를 모두 지웠으면 앞 페이지로 옮긴다.
      if (items.length === 0 && page > 1) setPage(Math.max(1, Math.min(page - 1, totalPages)));
      else setResult({ page, items, totalPages, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error = err instanceof ApiError ? err.message : "초대 코드 목록을 불러오지 못했습니다.";
      setResult({ page, items: [], totalPages: 1, error });
    }
  }, [begin, page]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const loaded = result?.page === page ? result : null;
  const invitations = loaded?.items ?? [];

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await adminApi.createInvitation({
        role,
        count: Number(count),
        expires_days: Number(days),
        memo: memo.trim() || null,
      });
      setIssued(created);
      setCopyState("idle");
      setMemo("");
      if (page === 1) await load();
      else setPage(1);
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "초대 코드를 만들지 못했습니다.");
    } finally {
      setIsCreating(false);
    }
  }

  async function copyIssued() {
    try {
      await navigator.clipboard.writeText(issued.map((item) => item.code).join("\n"));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  function revoke(invitation: InvitationInfo) {
    open("delete-confirm", {
      data: {
        title: "이 초대 코드를 삭제할까요?",
        target: `${invitation.code} (${roleName(invitation.role)}용)`,
        description: "삭제한 코드로는 가입할 수 없고, 되돌릴 수 없습니다.",
      },
      onSubmit: async () => {
        await adminApi.revokeInvitation(invitation.code);
        await load();
      },
    });
  }

  const deleteButton = (invitation: InvitationInfo) => (
    <Button
      variant="dangerText"
      size="compact"
      label="md"
      aria-label={`삭제, 초대 코드 ${invitation.code}`}
      onClick={() => revoke(invitation)}
    >
      삭제
    </Button>
  );

  return (
    <div className="flex flex-col gap-gutter-md">
      <Card aria-label="초대 코드 만들기" className="gap-gutter-md">
        <CardHeader title="초대 코드 만들기" />
        {createError ? (
          <div
            role="alert"
            className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
          >
            {createError}
          </div>
        ) : null}
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-sm items-end"
        >
          <div className="flex flex-col gap-gutter-xs max-lg:col-span-2">
            <label htmlFor="inv-role" className="font-label text-label-md">
              가입할 사람
            </label>
            <select
              id="inv-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "student" | "teacher")}
              className={inputClass}
            >
              <option value="student">학생</option>
              <option value="teacher">교사</option>
            </select>
          </div>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <label htmlFor="inv-count" className="font-label text-label-md">
              개수 (1~200)
            </label>
            <input
              id="inv-count"
              type="number"
              min={1}
              max={200}
              required
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs min-w-0">
            <label htmlFor="inv-days" className="font-label text-label-md">
              유효 일수 (1~365)
            </label>
            <input
              id="inv-days"
              type="number"
              min={1}
              max={365}
              required
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-gutter-xs max-lg:col-span-2">
            <label htmlFor="inv-memo" className="font-label text-label-md">
              메모 (선택)
            </label>
            <input
              id="inv-memo"
              type="text"
              maxLength={255}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 신입생 1차"
              className={inputClass}
            />
          </div>
          <Button type="submit" disabled={isCreating} className="gap-gutter-xs max-lg:col-span-2">
            <Icon name="confirmation_number" className="text-[18px]" />
            {isCreating ? "만드는 중..." : "만들기"}
          </Button>
        </form>
        {issued.length > 0 ? (
          <div className="rounded-md bg-success-container/40 p-gutter-md flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span
                role="status"
                className="font-label text-label-md text-on-success-container tabular-nums"
              >
                {roleName(issued[0].role)}용 초대 코드 {issued.length}개를 만들었습니다
              </span>
              <Button
                variant="text"
                size="compact"
                label="md"
                onClick={() => void copyIssued()}
                className="shrink-0"
              >
                <span aria-live="polite">{copyState === "copied" ? "복사했습니다" : "전체 복사"}</span>
              </Button>
            </div>
            {copyState === "failed" ? (
              <p role="alert" className="font-body text-body-sm text-error">
                복사하지 못했습니다. 아래 코드를 직접 선택해 복사해 주세요.
              </p>
            ) : null}
            <p className="font-mono text-mono-sm text-on-surface max-h-32 overflow-y-auto break-all select-all">
              {issued.map((item) => item.code).join(", ")}
            </p>
          </div>
        ) : null}
      </Card>

      {loaded?.error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-error font-body text-body-sm"
        >
          <span>{loaded.error}</span>
          <Button
            variant="secondary"
            size="compact"
            onClick={() => {
              setResult(null);
              void load();
            }}
            className="shrink-0"
          >
            다시 시도
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {!loaded ? (
              <EmptyCard>초대 코드 목록을 불러오는 중...</EmptyCard>
            ) : invitations.length === 0 ? (
              <EmptyCard>만든 초대 코드가 없습니다. 위에서 새로 만드세요.</EmptyCard>
            ) : (
              invitations.map((invitation) => (
                <ListCard
                  key={invitation.code}
                  dense
                  title={<span className="font-mono">{invitation.code}</span>}
                  caption={`${roleName(invitation.role)} · ${invitationStatus(invitation).label} · ${formatKstDateTime(invitation.expires_at)}까지`}
                  trailing={deleteButton(invitation)}
                />
              ))
            )}
          </div>
          <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {["코드", "가입할 사람", "사용 횟수", "만료 일시", "상태"].map((col) => (
                    <th
                      key={col}
                      scope="col"
                      className={cn(cellClass, "font-label text-label-md text-on-surface-variant")}
                    >
                      {col}
                    </th>
                  ))}
                  <th scope="col" className={cellClass}>
                    <span className="sr-only">삭제</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                {!loaded ? (
                  <EmptyRow colSpan={6}>초대 코드 목록을 불러오는 중...</EmptyRow>
                ) : invitations.length === 0 ? (
                  <EmptyRow colSpan={6}>만든 초대 코드가 없습니다. 위에서 새로 만드세요.</EmptyRow>
                ) : (
                  invitations.map((invitation) => {
                    const status = invitationStatus(invitation);
                    return (
                      <tr key={invitation.code}>
                        <td className={cn(cellClass, "font-mono text-mono-sm text-on-surface")}>
                          {invitation.code}
                        </td>
                        <td className={cellClass}>
                          <Badge tone={invitation.role === "teacher" ? "serenity" : "primary"}>
                            {roleName(invitation.role)}
                          </Badge>
                        </td>
                        <td className={cellClass}>
                          {invitation.used_count} / {invitation.max_uses}
                        </td>
                        <td className={cellClass}>{formatKstDateTime(invitation.expires_at)}</td>
                        <td className={cellClass}>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td className={cn(cellClass, "text-right")}>{deleteButton(invitation)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={loaded?.totalPages ?? 1} onChange={setPage} />
        </>
      )}
    </div>
  );
}
