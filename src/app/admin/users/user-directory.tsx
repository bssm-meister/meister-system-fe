"use client";

import { useCallback, useEffect, useState } from "react";
import StudentCreateDialog from "@/components/dialogs/student-create-dialog";
import TeacherCreateDialog from "@/components/dialogs/teacher-create-dialog";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import {
  adminApi,
  ApiError,
  apiGetEnvelope,
  apiPost,
  useAuth,
  type AuthRole,
  type PageMetadata,
} from "@/lib/api";
import type {
  AdminAccount,
  AdminUserPage,
  InvitationInfo,
} from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import { AccountDetail } from "./account-detail";
import { accountRoleLabel, accountRoleTone, formatAccountClassroom } from "./accounts";

type IssuedInvitation = {
  code: string;
  role: AuthRole;
  expires_at: string;
};

const tabs: Array<{
  label: string;
  mode: "users" | "invitations";
  role?: AuthRole;
  isDeleted?: boolean;
}> = [
  { label: "활성 계정", mode: "users", isDeleted: false },
  { label: "학생", mode: "users", role: "student", isDeleted: false },
  { label: "교사", mode: "users", role: "teacher", isDeleted: false },
  { label: "비활성 계정", mode: "users", isDeleted: true },
  { label: "초대 코드", mode: "invitations" },
];

const columns = ["아이디", "이름", "역할·직책", "학급", "이메일", "상태"];
const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

export function UserDirectory() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "student_code" | "name" | "created_desc">("default");
  const [unmask, setUnmask] = useState(false);
  const [page, setPage] = useState(1);

  const [users, setUsers] = useState<AdminAccount[]>([]);
  const [userTotal, setUserTotal] = useState(0);
  const [userMeta, setUserMeta] = useState<PageMetadata | null>(null);
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);

  const [invitations, setInvitations] = useState<InvitationInfo[]>([]);
  const [inviteMeta, setInviteMeta] = useState<PageMetadata | null>(null);
  const [inviteRole, setInviteRole] = useState<"student" | "teacher">("student");
  const [inviteCount, setInviteCount] = useState("10");
  const [inviteDays, setInviteDays] = useState("14");
  const [inviteMemo, setInviteMemo] = useState("");
  const [issuedList, setIssuedList] = useState<IssuedInvitation[]>([]);
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const { panelRef, scrollToPanel } = usePanelScroll();

  const currentTab = tabs[tab] ?? tabs[0];

  const hasClientFilterOrSort = Boolean(gradeFilter || classFilter || sortBy !== "default");

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 실제 BE 계약(GET /admin/users): role, is_deleted, search, page, size
      if (!hasClientFilterOrSort) {
        const res = await apiGetEnvelope<AdminUserPage>("/admin/users", {
          role: currentTab.role,
          is_deleted: currentTab.isDeleted ?? false,
          search: search || undefined,
          ...(isAdmin && unmask ? { unmask: true } : {}),
          page,
          size: 20,
        });
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        setUsers(items);
        setUserTotal(res.data?.total ?? items.length);
        setUserMeta((res.metadata as PageMetadata | null) ?? null);
        setSelectedUuid((prev) =>
          prev && items.some((item) => item.uuid === prev) ? prev : (items[0]?.uuid ?? null),
        );
        return;
      }

      // 학년·반 필터 또는 정렬 시 전체 페이지를 조회해 클라이언트 필터/정렬/페이지네이션 수행
      const all: AdminAccount[] = [];
      let currentPage = 1;
      let totalPages = 1;
      while (currentPage <= totalPages && currentPage <= 20) {
        const res = await apiGetEnvelope<AdminUserPage>("/admin/users", {
          role: currentTab.role,
          is_deleted: currentTab.isDeleted ?? false,
          search: search || undefined,
          ...(isAdmin && unmask ? { unmask: true } : {}),
          page: currentPage,
          size: 100,
        });
        const chunk = Array.isArray(res.data?.items) ? res.data.items : [];
        all.push(...chunk);
        const meta = res.metadata as PageMetadata | null;
        totalPages = meta?.total_pages ?? 1;
        if (chunk.length < 100) break;
        currentPage += 1;
      }

      const filtered = all.filter((account) => {
        if (gradeFilter && Number(account.grade) !== Number(gradeFilter)) return false;
        if (classFilter && Number(account.class_no) !== Number(classFilter)) return false;
        return true;
      });

      const sorted = [...filtered].sort((a, b) => {
        if (sortBy === "student_code") {
          const ga = a.grade ?? 99;
          const gb = b.grade ?? 99;
          if (ga !== gb) return ga - gb;
          const ca = a.class_no ?? 99;
          const cb = b.class_no ?? 99;
          if (ca !== cb) return ca - cb;
          const na = a.number ?? 999;
          const nb = b.number ?? 999;
          if (na !== nb) return na - nb;
          return a.name.localeCompare(b.name, "ko");
        }
        if (sortBy === "name") {
          return a.name.localeCompare(b.name, "ko");
        }
        if (sortBy === "created_desc") {
          return String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""));
        }
        return 0;
      });

      const pageSize = 20;
      const total = sorted.length;
      const computedTotalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, computedTotalPages);
      const start = (safePage - 1) * pageSize;
      const slice = sorted.slice(start, start + pageSize);

      setUsers(slice);
      setUserTotal(total);
      setUserMeta({
        page: safePage,
        size: pageSize,
        total_elements: total,
        total_pages: computedTotalPages,
        has_next: safePage < computedTotalPages,
        has_prev: safePage > 1,
      });
      setSelectedUuid((prev) =>
        prev && slice.some((item) => item.uuid === prev) ? prev : (slice[0]?.uuid ?? null),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "사용자 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, [
    classFilter,
    currentTab.isDeleted,
    currentTab.role,
    gradeFilter,
    hasClientFilterOrSort,
    isAdmin,
    page,
    search,
    sortBy,
    unmask,
  ]);

  const loadInvitations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.listInvitations({ page, size: 20 });
      setInvitations(Array.isArray(res.data) ? res.data : []);
      setInviteMeta((res.metadata as PageMetadata | null) ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "초대 코드 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (currentTab.mode === "invitations") {
        void loadInvitations();
      } else {
        void loadUsers();
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [currentTab.mode, loadInvitations, loadUsers]);

  function handleTabChange(nextIndex: number) {
    setTab(nextIndex);
    setPage(1);
    setError(null);
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleCreateInvitations(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreatingInvite) return;
    const parsedCount = Number(inviteCount);
    const parsedDays = Number(inviteDays);
    if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 200) {
      setError("발급 개수는 1 ~ 200 사이의 정수여야 합니다.");
      return;
    }
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 365) {
      setError("유효 일수는 1 ~ 365 사이의 정수여야 합니다.");
      return;
    }
    setIsCreatingInvite(true);
    setError(null);
    try {
      // 실제 BE 계약(POST /admin/users/invitations): 응답은 list[Issued] 배열
      const created = await apiPost<IssuedInvitation[]>("/admin/users/invitations", {
        role: inviteRole,
        count: parsedCount,
        expires_days: parsedDays,
        memo: inviteMemo.trim() || null,
      });
      setIssuedList(Array.isArray(created) ? created : []);
      setInviteMemo("");
      await loadInvitations();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "초대 코드 발급에 실패했습니다.");
    } finally {
      setIsCreatingInvite(false);
    }
  }

  async function handleRevokeInvitation(code: string) {
    setError(null);
    try {
      await adminApi.revokeInvitation(code);
      await loadInvitations();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "초대 코드 폐기에 실패했습니다.");
    }
  }

  const selected = users.find((account) => account.uuid === selectedUuid) ?? users[0] ?? null;

  return (
    <>
      <div className="flex flex-col gap-gutter-sm">
        <Breadcrumb items={["관리자", "사용자·명단"]} />
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
          <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
            <PageTitle>사용자·명단</PageTitle>
            <div className="max-lg:order-last max-lg:w-full">
              <SegmentedTabs
                label="사용자 명단 분류"
                size="sm"
                mobile="chips"
                defaultIndex={tab}
                items={tabs.map((t) => ({ label: t.label }))}
                onChange={handleTabChange}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            <Button
              type="button"
              variant="secondary"
              size="compact"
              onClick={() => setStudentModalOpen(true)}
              className="gap-gutter-xs"
            >
              <Icon name="person_add" className="text-[18px]" />
              학생 등록
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="compact"
              onClick={() => setTeacherModalOpen(true)}
              className="gap-gutter-xs"
            >
              <Icon name="badge" className="text-[18px]" />
              교사 등록
            </Button>
            {currentTab.mode === "users" ? (
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-gutter-xs">
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="이름·아이디 검색"
                  aria-label="사용자 검색"
                  className="min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
                />
                <Button type="submit" variant="secondary" size="compact">
                  검색
                </Button>
              </form>
            ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm text-error font-body text-body-sm"
        >
          {error}
        </div>
      ) : null}

      {currentTab.mode === "invitations" ? (
        <div className="flex flex-col gap-gutter-md">
          <Card aria-label="초대 코드 발급" className="gap-gutter-md">
            <CardHeader title="초대 코드 신규 발급" />
            <form
              onSubmit={(e) => void handleCreateInvitations(e)}
              className="grid lg:grid-cols-5 gap-gutter-sm items-end"
            >
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="inv-role" className="font-label text-label-md">
                  역할
                </label>
                <select
                  id="inv-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as "student" | "teacher")}
                  className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
                >
                  <option value="student">학생</option>
                  <option value="teacher">교사</option>
                </select>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="inv-count" className="font-label text-label-md">
                  개수 (1~200)
                </label>
                <input
                  id="inv-count"
                  type="number"
                  min={1}
                  max={200}
                  value={inviteCount}
                  onChange={(e) => setInviteCount(e.target.value)}
                  className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="inv-days" className="font-label text-label-md">
                  유효 일수 (1~365)
                </label>
                <input
                  id="inv-days"
                  type="number"
                  min={1}
                  max={365}
                  value={inviteDays}
                  onChange={(e) => setInviteDays(e.target.value)}
                  className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="inv-memo" className="font-label text-label-md">
                  메모 (선택)
                </label>
                <input
                  id="inv-memo"
                  type="text"
                  maxLength={255}
                  value={inviteMemo}
                  onChange={(e) => setInviteMemo(e.target.value)}
                  placeholder="예: 2026 신입생 1차"
                  className="min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm"
                />
              </div>
              <Button type="submit" disabled={isCreatingInvite} className="gap-gutter-xs">
                <Icon name="confirmation_number" className="text-[18px]" />
                {isCreatingInvite ? "발급 중..." : "발급"}
              </Button>
            </form>
            {issuedList.length > 0 ? (
              <div className="rounded-md bg-success-container/40 p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-success-container">
                    방금 발급된 코드 {issuedList.length}개
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard?.writeText(issuedList.map((i) => i.code).join("\n"))
                    }
                    className="font-label text-label-md text-primary hover:underline"
                  >
                    전체 복사
                  </button>
                </div>
                <div className="font-mono text-mono-sm text-on-surface max-h-32 overflow-y-auto break-all">
                  {issuedList.map((i) => i.code).join(", ")}
                </div>
              </div>
            ) : null}
          </Card>

          <div className="bg-surface-container-lowest rounded-lg overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {["코드", "역할", "사용량", "만료 일시", "상태", "관리"].map((col) => (
                    <th
                      key={col}
                      scope="col"
                      className={cn(cellClass, "font-label text-label-md text-on-surface-variant")}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant tabular-nums">
                {isLoading ? (
                  <EmptyRow colSpan={6}>초대 코드 목록을 불러오는 중...</EmptyRow>
                ) : invitations.length === 0 ? (
                  <EmptyRow colSpan={6}>발급된 초대 코드가 없습니다.</EmptyRow>
                ) : (
                  invitations.map((inv) => (
                    <tr key={inv.code}>
                      <td className={cn(cellClass, "font-mono text-mono-sm text-on-surface")}>
                        {inv.code}
                      </td>
                      <td className={cellClass}>
                        <Badge tone={inv.role === "teacher" ? "serenity" : "primary"}>
                          {inv.role === "teacher" ? "교사" : "학생"}
                        </Badge>
                      </td>
                      <td className={cellClass}>
                        {inv.used_count} / {inv.max_uses}
                      </td>
                      <td className={cellClass}>{inv.expires_at}</td>
                      <td className={cellClass}>
                        <Badge
                          tone={
                            inv.is_expired
                              ? "error"
                              : inv.used_count >= inv.max_uses
                                ? "neutral"
                                : "success"
                          }
                        >
                          {inv.is_expired
                            ? "만료"
                            : inv.used_count >= inv.max_uses
                              ? "사용 완료"
                              : "유효"}
                        </Badge>
                      </td>
                      <td className={cellClass}>
                        <button
                          type="button"
                          onClick={() => void handleRevokeInvitation(inv.code)}
                          className="font-label text-label-md text-error hover:underline"
                        >
                          폐기
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            meta={inviteMeta}
            onChange={(next) => setPage(next)}
          />
        </div>
      ) : (
        <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                총 {userTotal}명
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <select
                  aria-label="학년 필터"
                  value={gradeFilter}
                  onChange={(e) => {
                    setGradeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
                >
                  <option value="">전체 학년</option>
                  <option value="1">1학년</option>
                  <option value="2">2학년</option>
                  <option value="3">3학년</option>
                </select>
                <select
                  aria-label="반 필터"
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
                >
                  <option value="">전체 반</option>
                  <option value="1">1반</option>
                  <option value="2">2반</option>
                  <option value="3">3반</option>
                  <option value="4">4반</option>
                </select>
                <select
                  aria-label="정렬 기준"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(
                      e.target.value as "default" | "student_code" | "name" | "created_desc",
                    );
                    setPage(1);
                  }}
                  className="min-h-9 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
                >
                  <option value="default">기본 정렬</option>
                  <option value="student_code">학번순</option>
                  <option value="name">이름순</option>
                  <option value="created_desc">최신 등록순</option>
                </select>
                {isAdmin ? (
                  <button
                    type="button"
                    aria-pressed={unmask}
                    onClick={() => setUnmask((prev) => !prev)}
                    className={cn(
                      "inline-flex items-center gap-1 min-h-9 px-gutter-sm rounded-md border font-label text-label-sm whitespace-nowrap transition-colors duration-state-change",
                      unmask
                        ? "border-primary/40 bg-primary-soft text-primary"
                        : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:text-on-surface",
                    )}
                  >
                    <Icon name={unmask ? "visibility_off" : "visibility"} className="text-[16px]" />
                    {unmask ? "마스킹 켜기" : "마스킹 해제"}
                  </button>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col gap-gutter-sm lg:hidden">
              {isLoading ? (
                <EmptyCard>사용자 목록을 불러오는 중...</EmptyCard>
              ) : users.length === 0 ? (
                <EmptyCard>조건에 맞는 계정이 없습니다.</EmptyCard>
              ) : (
                users.map((account) => (
                  <ListCard
                    key={account.uuid}
                    dense
                    title={`${account.name} · ${account.id}`}
                    caption={`${accountRoleLabel(account)} · ${account.email ?? "이메일 없음"}`}
                    trailing={
                      <Badge tone={account.is_deleted ? "error" : "success"} size="sm">
                        {account.is_deleted ? "비활성" : "활성"}
                      </Badge>
                    }
                    selected={account.uuid === selected?.uuid}
                    onSelect={() => {
                      setSelectedUuid(account.uuid);
                      scrollToPanel();
                    }}
                  />
                ))
              )}
            </div>
            <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                  <tr>
                    {columns.map((column) => (
                      <th
                        key={column}
                        scope="col"
                        className={cn(
                          cellClass,
                          "font-label text-label-md text-on-surface-variant",
                        )}
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant">
                  {isLoading ? (
                    <EmptyRow colSpan={columns.length}>사용자 목록을 불러오는 중...</EmptyRow>
                  ) : users.length === 0 ? (
                    <EmptyRow colSpan={columns.length}>조건에 맞는 계정이 없습니다.</EmptyRow>
                  ) : (
                    users.map((account) => (
                      <SelectableRow
                        key={account.uuid}
                        selected={account.uuid === selected?.uuid}
                        selectedClassName="bg-primary-soft/60"
                        onSelect={() => setSelectedUuid(account.uuid)}
                      >
                        <td
                          className={cn(
                            cellClass,
                            "font-mono text-label-md",
                            account.uuid === selected?.uuid && "text-primary",
                          )}
                        >
                          {account.id}
                        </td>
                        <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                          {account.name}
                        </td>
                        <td className={cellClass}>
                          <Badge tone={accountRoleTone(account)}>{accountRoleLabel(account)}</Badge>
                        </td>
                        <td className={cellClass}>{formatAccountClassroom(account) ?? "—"}</td>
                        <td className={cellClass}>{account.email ?? "—"}</td>
                        <td className={cellClass}>
                          <Badge tone={account.is_deleted ? "error" : "success"}>
                            {account.is_deleted ? "비활성" : "활성"}
                          </Badge>
                        </td>
                      </SelectableRow>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={page} meta={userMeta} onChange={(next) => setPage(next)} />
          </div>
          {selected ? (
            <AccountDetail
              ref={panelRef}
              account={selected}
              onUpdated={() => void loadUsers()}
            />
          ) : null}
        </div>
      )}
      {studentModalOpen ? (
        <StudentCreateDialog
          onClose={() => setStudentModalOpen(false)}
          onCreated={() => {
            if (currentTab.mode !== "users") {
              setTab(0);
              setPage(1);
            } else {
              void loadUsers();
            }
          }}
        />
      ) : null}
      {teacherModalOpen ? (
        <TeacherCreateDialog
          onClose={() => setTeacherModalOpen(false)}
          onCreated={() => {
            if (currentTab.mode !== "users") {
              setTab(0);
              setPage(1);
            } else {
              void loadUsers();
            }
          }}
        />
      ) : null}
    </>
  );
}

function Pagination({
  page,
  meta,
  onChange,
}: {
  page: number;
  meta: PageMetadata | null;
  onChange: (page: number) => void;
}) {
  if (!meta || meta.total_pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-gutter-sm tabular-nums">
      <Button
        variant="secondary"
        size="sm"
        disabled={!meta.has_prev && page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
      >
        이전
      </Button>
      <span className="font-label text-label-md text-on-surface-variant">
        {page} / {meta.total_pages}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={!meta.has_next && page >= meta.total_pages}
        onClick={() => onChange(page + 1)}
      >
        다음
      </Button>
    </div>
  );
}
