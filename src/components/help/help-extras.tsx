"use client";

import { useDialog } from "@/components/dialogs/dialog-provider";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ErrorNotice } from "@/components/ui/error-notice";
import { Icon } from "@/components/ui/icon";
import { apiGet } from "@/lib/api/client";
import { formatKstDate } from "@/lib/certification";
import { useKeyedLoad } from "@/lib/hooks/use-keyed-load";
import { screenLabel, type Role } from "@/lib/roles";

type BugReportItem = {
  id: number;
  created_at: string;
  reporter_id: string | null;
  reporter_role: string | null;
  title: string;
  description: string;
  page_path: string | null;
};

export function HelpExtras({ role }: { role: Role }) {
  const { open } = useDialog();

  const bugReports = useKeyedLoad(
    role === "admin" ? "admin-bug-reports" : "skip-bug-reports",
    async () => (role === "admin" ? apiGet<BugReportItem[]>("/admin/bug-reports") : []),
  );

  return (
    <Card aria-label="버그 신고" className="gap-gutter-sm">
      <CardHeader title="버그 · 오류 신고">
        <Button
          variant="secondary"
          size="compact"
          onClick={() =>
            open("bug-report", {
              data: {
                onSubmitted: () => {
                  if (role === "admin") bugReports.reload();
                },
              },
            })
          }
          className="gap-gutter-xs"
        >
          <Icon name="bug_report" className="text-[16px]" />
          버그 신고하기
        </Button>
      </CardHeader>
      <p className="font-body text-body-md text-on-surface-variant">
        오류나 불편한 점을 발견하면 언제든 신고해 주세요. 담당자가 확인 후 조치합니다.
      </p>
      {role === "admin" && bugReports.error ? (
        <ErrorNotice onRetry={bugReports.reload}>
          접수된 신고를 불러오지 못했습니다. {bugReports.error}
        </ErrorNotice>
      ) : null}
      {role === "admin" && bugReports.data && bugReports.data.length > 0 ? (
        <ul className="divide-y divide-outline-variant/30 pt-gutter-xs font-body text-body-sm">
          {bugReports.data.map((item) => (
            <li key={item.id} className="py-2 flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-title text-title-sm text-on-surface">{item.title}</span>
                <span className="text-label-sm text-on-surface-variant tabular-nums">
                  {item.reporter_id ?? "익명"} ({item.reporter_role ?? "-"}) ·{" "}
                  {formatKstDate(item.created_at)}
                </span>
              </div>
              {item.page_path ? (
                <p className="text-label-md text-on-surface-variant">
                  화면: {screenLabel(item.page_path)}
                </p>
              ) : null}
              <p className="text-on-surface-variant whitespace-pre-wrap">{item.description}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
