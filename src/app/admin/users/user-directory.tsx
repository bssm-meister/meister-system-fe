"use client";

import { useState } from "react";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { PageTitle } from "@/components/shell/page-layout";
import { usePanelScroll } from "@/components/shell/use-panel-scroll";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ListCard } from "@/components/ui/list-card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { SelectableRow } from "@/components/ui/table-rows";
import { roleLabel, roleTone, statusTone, type Account } from "@/lib/user-account";
import { cn } from "@/lib/cn";
import { AccountDetail } from "./account-detail";
import { accounts } from "./accounts";

const tabs: Array<{ label: string; kind?: Account["kind"] }> = [
  { label: "가입 계정 312" },
  { label: "학생 명단 288", kind: "학생" },
  { label: "교사 명단 41", kind: "교사" },
];

const columns = ["아이디", "이름", "역할·직책", "이메일", "상태", "최근 로그인"];
const cellClass = "px-gutter-sm py-gutter-sm whitespace-nowrap";

export function UserDirectory() {
  const [tab, setTab] = useState(0);
  const [selectedId, setSelectedId] = useState(accounts[0].loginId);
  const { panelRef, scrollToPanel } = usePanelScroll();
  const { kind } = tabs[tab];
  const visible = accounts.filter((account) => !kind || account.kind === kind);
  const selected = visible.find(({ loginId }) => loginId === selectedId) ?? visible[0];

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
                items={[...tabs, { label: "초대 코드", dialog: "invite-code" }]}
                onChange={setTab}
              />
            </div>
          </div>
          <Button dialog="invite-code" smallOnMobile>
            <Icon name="person_add" className="text-[16px] lg:text-[18px]" />
            개별 등록
          </Button>
        </div>
      </div>
      <div className="flex max-lg:flex-col items-stretch lg:items-start gap-gutter-md">
        <div className="flex-1 min-w-0">
          <div className="flex flex-col gap-gutter-sm lg:hidden">
            {visible.map((account) => (
              <ListCard
                key={account.loginId}
                dense
                title={`${account.name} · ${account.loginId}`}
                caption={`${roleLabel(account)} · ${account.email}`}
                trailing={
                  <Badge tone={statusTone[account.status]} size="sm">
                    {account.status}
                  </Badge>
                }
                selected={account === selected}
                onSelect={() => {
                  setSelectedId(account.loginId);
                  scrollToPanel();
                }}
              />
            ))}
          </div>
          <div className="max-lg:hidden bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className={cn(cellClass, "font-label text-label-md text-on-surface-variant")}
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-body text-body-md text-on-surface-variant">
                {visible.map((account) => (
                  <SelectableRow
                    key={account.loginId}
                    selected={account === selected}
                    selectedClassName="bg-primary-soft/60"
                    onSelect={() => setSelectedId(account.loginId)}
                  >
                    <td
                      className={cn(
                        cellClass,
                        "font-mono text-label-md",
                        account === selected && "text-primary",
                      )}
                    >
                      {account.loginId}
                    </td>
                    <td className={cn(cellClass, "font-title text-title-md text-on-surface")}>
                      {account.name}
                    </td>
                    <td className={cellClass}>
                      <Badge tone={roleTone(account)}>{roleLabel(account)}</Badge>
                    </td>
                    <td className={cellClass}>{account.email}</td>
                    <td className={cellClass}>
                      <Badge tone={statusTone[account.status]}>{account.status}</Badge>
                    </td>
                    <td className={cn(cellClass, "tabular-nums")}>{account.lastLogin}</td>
                  </SelectableRow>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <AccountDetail ref={panelRef} account={selected} />
      </div>
    </>
  );
}
