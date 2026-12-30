"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { AccountBulkData } from "@/components/dialogs/account-bulk-dialog";
import { useDialog } from "@/components/dialogs/dialog-provider";
import { PageTitle } from "@/components/shell/page-layout";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyCard, ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { EmptyRow, SelectableRow } from "@/components/ui/table-rows";
import { adminApi, ApiError, fetchAllPages, useAcademicYear, useAuth, type AuthRole, type PageMetadata } from "@/lib/api";
import type { AdminAccount } from "@/lib/api/endpoints/admin";
import { cn } from "@/lib/cn";
import { useLatestRequest } from "@/lib/hooks/use-latest-request";
import { AccountDetail } from "./account-detail";
import { accountRoleLabel, accountRoleTone, formatAccountClassroom } from "./accounts";
import { InvitationPanel } from "./invitation-panel";
import { Pagination } from "@/components/ui/pagination";

type UserTab = {
  label: string;
  /** 목록 위에 쓰는 전체 인원 설명 */
  totalLabel: string;
  role?: AuthRole;
  isDeleted: boolean;
};

const userTabs: UserTab[] = [
  { label: "사용 중인 계정", totalLabel: "비활성 계정을 뺀 전체", isDeleted: false },
  { label: "학생", totalLabel: "비활성 계정을 뺀 학생", role: "student", isDeleted: false },
  { label: "교사", totalLabel: "비활성 계정을 뺀 교사", role: "teacher", isDeleted: false },
  { label: "비활성 계정", totalLabel: "비활성 계정", isDeleted: true },
];
const STUDENT_TAB = 1;
const TEACHER_TAB = 2;

const PAGE_SIZE = 20;

const sortOptions = [
  { value: "default", label: "기본 정렬" },
  { value: "student_code", label: "학번순" },
  { value: "name", label: "이름순" },
  { value: "created_desc", label: "최신 등록순" },
] as const;
type SortBy = (typeof sortOptions)[number]["value"];

const byName = (a: AdminAccount, b: AdminAccount) => a.name.localeCompare(b.name, "ko");
const comparators: Record<
  Exclude<SortBy, "default">,
  (a: AdminAccount, b: AdminAccount) => number
> = {
  // 학급이 없는 계정은 맨 뒤에 둔다.
  student_code: (a, b) =>
    (a.grade ?? 99) - (b.grade ?? 99) ||
    (a.class_no ?? 99) - (b.class_no ?? 99) ||
    (a.number ?? 999) - (b.number ?? 999) ||
    byName(a, b),
  name: byName,
  created_desc: (a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")),
};

type LoadedUsers = {
  /** 어떤 탭·검색어·필터·정렬·페이지로 불러왔는지 */
  key: string;
  items: AdminAccount[];
  total: number;
  totalPages: number;
  error: string | null;
};

type BulkNotice = {
  text: string;
  /** 처리하지 못한 계정과 이유 */
  failures: Array<{ uuid: string; label: string; reason: string }>;
};

const columns = ["아이디", "이름", "역할·직책", "학급", "이메일", "상태"];
const selectClass =
  "min-h-10 px-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface";
const cellClass = "px-gutter-xs xl:px-gutter-sm py-gutter-sm whitespace-nowrap";

export function UserDirectory() {
  const { open } = useDialog();
  const { user } = useAuth();
  const { year } = useAcademicYear();
  const isAdmin = user?.role === "admin";
  const begin = useLatestRequest();
  const { panelRef, scrollToPanel } = usePanelScroll();

  const [tab, setTab] = useState(0);
  /** 누르지 않고 탭을 옮길 때 탭의 선택 표시를 맞춘다 */
  const [tabsKey, setTabsKey] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("default");
  /** 서버는 이름·아이디·이메일의 일부를 가려서 준다. 관리자는 가리지 않은 값을 볼 수 있다. */
  const [unmask, setUnmask] = useState(false);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<LoadedUsers | null>(null);
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);
  /** 고른 계정. 다른 쪽에서 고른 사람도 이름을 보여 줄 수 있게 계정을 통째로 둔다. */
  const [checked, setChecked] = useState<Map<string, AdminAccount>>(() => new Map());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<BulkNotice | null>(null);

  /** 마지막 탭은 초대 코드라 계정 목록이 없다 */
  const userTab = userTabs.at(tab) ?? null;
  const key = [year, tab, page, gradeFilter, classFilter, sortBy, unmask, search].join("|");

  const load = useCallback(async () => {
    const isCurrent = begin();
    if (!userTab) return;
    try {
      const query = {
        role: userTab.role,
        is_deleted: userTab.isDeleted,
        year,
        search: search || undefined,
        ...(isAdmin && unmask ? { unmask: true } : {}),
      };
      // 서버는 학년·반 필터와 정렬을 지원하지 않으므로, 이때는 모두 받아 화면에서 처리한다.
      if (gradeFilter || classFilter || sortBy !== "default") {
        const all = await fetchAllPages(
          async (nextPage, size) => {
            const { data } = await adminApi.listUsers({ ...query, page: nextPage, size });
            return { items: data?.items ?? [], total: data?.total };
          },
          { key: (account) => account.uuid },
        );
        if (!isCurrent()) return;
        const matched = all.items.filter(
          (account) =>
            (!gradeFilter || account.grade === Number(gradeFilter)) &&
            (!classFilter || account.class_no === Number(classFilter)),
        );
        if (sortBy !== "default") matched.sort(comparators[sortBy]);
        const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
        if (page > totalPages) setPage(totalPages);
        else
          setResult({
            key,
            items: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
            total: matched.length,
            totalPages,
            error: null,
          });
        return;
      }
      const res = await adminApi.listUsers({ ...query, page, size: PAGE_SIZE });
      if (!isCurrent()) return;
      const items = res.data?.items ?? [];
      const totalPages = (res.metadata as PageMetadata | null)?.total_pages ?? 1;
      // 마지막 페이지의 계정이 모두 빠졌으면 앞 페이지로 옮긴다.
      if (items.length === 0 && page > 1) setPage(Math.max(1, Math.min(page - 1, totalPages)));
      else setResult({ key, items, total: res.data?.total ?? items.length, totalPages, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      const error = err instanceof ApiError ? err.message : "사용자 목록을 불러오지 못했습니다.";
      setResult({ key, items: [], total: 0, totalPages: 1, error });
    }
  }, [begin, classFilter, gradeFilter, isAdmin, key, page, search, sortBy, unmask, userTab, year]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load, reloadCount]);

  const loaded = result?.key === key ? result : null;
  const users = loaded?.items ?? [];
  const selected = users.find((account) => account.uuid === selectedUuid) ?? users[0] ?? null;

  const selectableUsers = users.filter(
    (account) => userTab?.isDeleted || account.uuid !== user?.uuid,
  );
  const pageCheckedCount = selectableUsers.filter((account) =>
    checked.has(account.uuid),
  ).length;
  const allPageChecked =
    selectableUsers.length > 0 && pageCheckedCount === selectableUsers.length;
  const somePageChecked = pageCheckedCount > 0 && !allPageChecked;

  function toggleChecked(account: AdminAccount) {
    setBulkNotice(null);
    setChecked((prev) => {
      const next = new Map(prev);
      if (!next.delete(account.uuid)) next.set(account.uuid, account);
      return next;
    });
  }

  function toggleAllOnPage() {
    setBulkNotice(null);
    setChecked((prev) => {
      const next = new Map(prev);
      for (const account of selectableUsers) {
        if (allPageChecked) next.delete(account.uuid);
        else next.set(account.uuid, account);
      }
      return next;
    });
  }

  function clearChecked() {
    setChecked(new Map());
  }

  function confirmBulkAction() {
    if (!userTab || checked.size === 0 || bulkBusy) return;
    const accounts = [...checked.values()];
    const data: AccountBulkData = {
      mode: userTab.isDeleted ? "restore" : "deactivate",
      accounts,
    };
    open("account-bulk", {
      data,
      onSubmit: (form) => runBulkAction(data, String(form.get("reason") ?? "").trim()),
    });
  }

  async function runBulkAction({ mode, accounts }: AccountBulkData, reason: string) {
    setBulkBusy(true);
    setBulkNotice(null);
    try {
      const results = await Promise.allSettled(
        accounts.map(({ uuid }) =>
          mode === "restore" ? adminApi.restoreUser(uuid) : adminApi.softDeleteUser(uuid, reason),
        ),
      );
      const failed = new Map<string, AdminAccount>();
      const failures: BulkNotice["failures"] = [];
      results.forEach((result, index) => {
        if (result.status === "fulfilled") return;
        const account = accounts[index];
        failed.set(account.uuid, account);
        failures.push({
          uuid: account.uuid,
          label: `${account.name} (${account.id})`,
          reason:
            result.reason instanceof ApiError
              ? result.reason.message
              : "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        });
      });
      const actionLabel = mode === "restore" ? "다시 사용하게 했습니다" : "비활성화했습니다";
      const succeeded = accounts.length - failures.length;
      setBulkNotice({
        text:
          failures.length === 0
            ? `${succeeded}명을 ${actionLabel}.`
            : `${succeeded > 0 ? `${succeeded}명을 ${actionLabel}. ` : ""}아래 ${failures.length}명은 처리하지 못해 선택해 두었습니다.`,
        failures,
      });
      // 처리하지 못한 사람만 남겨 바로 다시 시도할 수 있게 한다.
      setChecked(failed);
      setReloadCount((prev) => prev + 1);
    } finally {
      setBulkBusy(false);
    }
  }

  function applySearch(next: string) {
    setPage(1);
    setSearch(next);
    clearChecked();
  }

  /** 새로 만든 계정이 있는 탭으로 옮겨 보여 준다 */
  function showTab(nextTab: number) {
    setTab(nextTab);
    setTabsKey((prev) => prev + 1);
    setSearchInput("");
    setGradeFilter("");
    setClassFilter("");
    setSortBy("default");
    clearChecked();
    applySearch("");
    setReloadCount((prev) => prev + 1);
  }

  const emptyMessage = search
    ? `‘${search}’에 맞는 계정이 없습니다. 검색어나 분류를 바꿔 보세요.`
    : gradeFilter || classFilter
      ? "고른 학년·반에 맞는 계정이 없습니다."
      : "이 분류에 계정이 없습니다.";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-gutter-md">
          <PageTitle>사용자·명단</PageTitle>
          <div className="max-lg:order-last max-lg:w-full">
            <SegmentedTabs
              key={tabsKey}
              label="사용자 명단 분류"
              size="sm"
              mobile="chips"
              defaultIndex={tab}
              items={[...userTabs.map(({ label }) => ({ label })), { label: "초대 코드" }]}
              onChange={(index) => {
                setTab(index);
                setPage(1);
                clearChecked();
                setBulkNotice(null);
              }}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("student-create", { data: { onCreated: () => showTab(STUDENT_TAB) } })
            }
            className="gap-gutter-xs"
          >
            <Icon name="person_add" className="text-[18px]" />
            학생 등록
          </Button>
          <Button
            variant="secondary"
            size="compact"
            onClick={() =>
              open("teacher-create", { data: { onCreated: () => showTab(TEACHER_TAB) } })
            }
            className="gap-gutter-xs"
          >
            <Icon name="badge" className="text-[18px]" />
            교사 등록
          </Button>
          <Link
            href="/admin/import"
            className={buttonClass({
              variant: "secondary",
              size: "compact",
              className: "gap-gutter-xs",
            })}
          >
            <Icon name="upload_file" className="text-[18px]" />
            명단 일괄 등록
          </Link>
        </div>
      </div>

      {!userTab ? (
        <InvitationPanel />
      ) : (
        <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
          <div className="flex-1 min-w-0 flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  applySearch(searchInput.trim());
                }}
                className="flex items-center gap-gutter-xs max-lg:w-full"
              >
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => {
                    setSearchInput(event.target.value);
                    if (!event.target.value) applySearch("");
                  }}
                  placeholder="이름·아이디 검색"
                  aria-label="이름이나 아이디로 검색"
                  className="flex-1 min-w-0 min-h-10 px-gutter-md rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-sm text-on-surface"
                />
                <Button type="submit" variant="secondary" size="compact">
                  검색
                </Button>
              </form>
              {loaded && !loaded.error ? (
                <p
                  role="status"
                  className="font-label text-label-md text-on-surface-variant tabular-nums"
                >
                  {search ? `‘${search}’ 검색 결과, ` : ""}
                  {userTab.totalLabel}
                  {gradeFilter ? ` ${gradeFilter}학년` : ""}
                  {classFilter ? ` ${classFilter}반` : ""} {loaded.total}명
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              <select
                aria-label="학년"
                value={gradeFilter}
                onChange={(event) => {
                  setGradeFilter(event.target.value);
                  setPage(1);
                  clearChecked();
                }}
                className={selectClass}
              >
                <option value="">전체 학년</option>
                {[1, 2, 3].map((grade) => (
                  <option key={grade} value={grade}>
                    {grade}학년
                  </option>
                ))}
              </select>
              <select
                aria-label="반"
                value={classFilter}
                onChange={(event) => {
                  setClassFilter(event.target.value);
                  setPage(1);
                  clearChecked();
                }}
                className={selectClass}
              >
                <option value="">전체 반</option>
                {[1, 2, 3, 4].map((classNo) => (
                  <option key={classNo} value={classNo}>
                    {classNo}반
                  </option>
                ))}
              </select>
              <select
                aria-label="정렬"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value as SortBy);
                  setPage(1);
                }}
                className={selectClass}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {isAdmin ? (
                <Button
                  variant="secondary"
                  size="compact"
                  label="md"
                  aria-pressed={unmask}
                  onClick={() => setUnmask((prev) => !prev)}
                  className="gap-gutter-xs aria-pressed:border-primary/40 aria-pressed:bg-primary-soft aria-pressed:text-primary"
                >
                  <Icon name={unmask ? "check" : "visibility"} className="text-[16px]" />
                  개인정보 모두 보기
                </Button>
              ) : null}
            </div>
            {bulkNotice ? (
              <div
                role={bulkNotice.failures.length > 0 ? "alert" : "status"}
                className={cn(
                  "rounded-md px-gutter-md py-gutter-xs flex items-start justify-between gap-gutter-sm font-body text-body-sm",
                  bulkNotice.failures.length > 0
                    ? "bg-error-container text-error"
                    : "bg-primary-soft text-primary",
                )}
              >
                <div className="min-w-0 flex flex-col gap-gutter-xs">
                  <span>{bulkNotice.text}</span>
                  {bulkNotice.failures.length > 0 ? (
                    <ul className="max-h-[200px] overflow-y-auto flex flex-col gap-1">
                      {bulkNotice.failures.map((failure) => (
                        <li key={failure.uuid} className="break-words">
                          <strong>{failure.label}</strong> {failure.reason}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => setBulkNotice(null)}
                  className="font-label text-label-md underline-offset-2 hover:underline shrink-0"
                >
                  닫기
                </button>
              </div>
            ) : null}
            {checked.size > 0 ? (
              <div className="rounded-md border border-primary/30 bg-primary-soft/60 px-gutter-md py-gutter-xs flex flex-wrap items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-primary tabular-nums">
                  {checked.size}명 선택됨
                </span>
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <Button
                    variant={userTab.isDeleted ? "primary" : "dangerText"}
                    size="compact"
                    disabled={bulkBusy}
                    onClick={confirmBulkAction}
                    className="gap-gutter-xs"
                  >
                    <Icon
                      name={userTab.isDeleted ? "restore" : "person_off"}
                      className="text-[16px]"
                    />
                    {bulkBusy
                      ? "처리 중..."
                      : userTab.isDeleted
                        ? "선택 복구"
                        : "선택 비활성화"}
                  </Button>
                  <Button
                    variant="secondary"
                    size="compact"
                    disabled={bulkBusy}
                    onClick={clearChecked}
                  >
                    선택 해제
                  </Button>
                </div>
              </div>
            ) : null}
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
                    <EmptyCard>사용자 목록을 불러오는 중...</EmptyCard>
                  ) : users.length === 0 ? (
                    <EmptyCard>{emptyMessage}</EmptyCard>
                  ) : (
                    users.map((account) => {
                      const disabled = !userTab.isDeleted && account.uuid === user?.uuid;
                      const isChecked = checked.has(account.uuid);
                      return (
                        <div key={account.uuid} className="flex items-center gap-gutter-xs">
                          <input
                            type="checkbox"
                            aria-label={`${account.name} 선택`}
                            checked={isChecked}
                            disabled={disabled}
                            onChange={() => toggleChecked(account)}
                            className="w-4 h-4 accent-primary shrink-0 disabled:opacity-40"
                          />
                          <div className="flex-1 min-w-0">
                            <ListCard
                              dense
                              title={`${account.name} · ${account.id}`}
                              caption={`${accountRoleLabel(account)} · ${formatAccountClassroom(account) ?? account.email ?? "이메일 없음"}`}
                              trailing={
                                account.is_deleted ? (
                                  <Badge tone="neutral" size="sm">
                                    비활성
                                  </Badge>
                                ) : undefined
                              }
                              selected={account.uuid === selected?.uuid}
                              onSelect={() => {
                                setSelectedUuid(account.uuid);
                                scrollToPanel();
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                      <tr>
                        <th scope="col" className={cn(cellClass, "w-10")}>
                          <input
                            type="checkbox"
                            aria-label="현재 페이지 전체 선택"
                            checked={allPageChecked}
                            ref={(el) => {
                              if (el) el.indeterminate = somePageChecked;
                            }}
                            disabled={selectableUsers.length === 0}
                            onChange={toggleAllOnPage}
                            className="w-4 h-4 accent-primary align-middle disabled:opacity-40"
                          />
                        </th>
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
                      {!loaded ? (
                        <EmptyRow colSpan={columns.length + 1}>
                          사용자 목록을 불러오는 중...
                        </EmptyRow>
                      ) : users.length === 0 ? (
                        <EmptyRow colSpan={columns.length + 1}>{emptyMessage}</EmptyRow>
                      ) : (
                        users.map((account) => {
                          const disabled = !userTab.isDeleted && account.uuid === user?.uuid;
                          const isChecked = checked.has(account.uuid);
                          return (
                            <SelectableRow
                              key={account.uuid}
                              selected={account.uuid === selected?.uuid}
                              selectedClassName="bg-primary-soft/60"
                              onSelect={() => setSelectedUuid(account.uuid)}
                            >
                              <td
                                className={cn(cellClass, "w-10")}
                                onClick={(event) => event.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  aria-label={`${account.name} 선택`}
                                  checked={isChecked}
                                  disabled={disabled}
                                  onChange={() => toggleChecked(account)}
                                  className="w-4 h-4 accent-primary align-middle disabled:opacity-40"
                                />
                              </td>
                              <td
                                className={cn(
                                  cellClass,
                                  "font-mono text-label-md",
                                  account.uuid === selected?.uuid && "text-primary",
                                )}
                              >
                                {account.id}
                              </td>
                            <td
                              className={cn(cellClass, "font-title text-title-md text-on-surface")}
                            >
                              {account.name}
                            </td>
                            <td className={cellClass}>
                              <Badge tone={accountRoleTone(account)}>
                                {accountRoleLabel(account)}
                              </Badge>
                            </td>
                            <td className={cellClass}>{formatAccountClassroom(account) ?? "—"}</td>
                            <td className={cellClass}>{account.email ?? "—"}</td>
                            <td className={cellClass}>
                              <Badge tone={account.is_deleted ? "neutral" : "success"}>
                                {account.is_deleted ? "비활성" : "사용 중"}
                              </Badge>
                            </td>
                          </SelectableRow>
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
          {selected ? (
            <AccountDetail
              key={selected.uuid}
              ref={panelRef}
              account={selected}
              onUpdated={() => void load()}
            />
          ) : null}
        </div>
      )}
    </>
  );
}
