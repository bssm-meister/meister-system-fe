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
import { helpContacts } from "./help-topics";

type BugReportItem = {
  id: number;
  created_at: string;
  reporter_id: string | null;
  reporter_role: string | null;
  title: string;
  description: string;
  page_path: string | null;
};

/** 도움말로 풀리지 않을 때 물어볼 곳. 관리자에게는 들어온 문의도 보인다. */
export function HelpContact({ role }: { role: Role }) {
  const { open } = useDialog();
  const inquiries = useKeyedLoad(
    role === "admin" ? "admin-bug-reports" : "skip-bug-reports",
    async () => (role === "admin" ? apiGet<BugReportItem[]>("/admin/bug-reports") : []),
  );

  return (
    <Card aria-label="문의하기" className="gap-gutter-md">
      <CardHeader title="문의하기">
        <Button
          variant="secondary"
          size="compact"
          onClick={() =>
            open("bug-report", {
              data: {
                onSubmitted: () => {
                  if (role === "admin") inquiries.reload();
                },
              },
            })
          }
          className="gap-gutter-xs"
        >
          <Icon name="chat" className="text-[18px]" />
          문의하기
        </Button>
      </CardHeader>
      <div className="flex flex-col gap-gutter-xs font-body text-body-lg text-on-surface-variant text-pretty">
        <p>오류나 불편한 점은 ‘문의하기’로 보내 주세요. 다른 화면에서도 메뉴에서 바로 열 수 있습니다.</p>
        <p>{helpContacts[role]}</p>
      </div>
      {role === "admin" ? (
        <section aria-labelledby="inquiries-title" className="flex flex-col gap-gutter-xs">
          <h3 id="inquiries-title" className="font-title text-title-md text-on-surface">
            접수된 문의
          </h3>
          {inquiries.error ? (
            <ErrorNotice onRetry={inquiries.reload}>
              접수된 문의를 불러오지 못했습니다. {inquiries.error}
            </ErrorNotice>
          ) : null}
          {inquiries.data?.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">접수된 문의가 없습니다.</p>
          ) : null}
          {inquiries.data && inquiries.data.length > 0 ? (
            <ul className="divide-y divide-outline-variant/30 font-body text-body-sm">
              {inquiries.data.map((item) => (
                <li key={item.id} className="py-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">{item.title}</span>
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
        </section>
      ) : null}
    </Card>
  );
}
