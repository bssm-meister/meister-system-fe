import type { Metadata } from "next";
import { PageMain } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { AuditLog } from "./audit-log";

export const metadata: Metadata = { title: "감사 로그" };

export default function AdminAuditPage() {
  return (
    <PageMain compact className="lg:max-xl:p-gutter-md">
      <AuditLog
        aside={
          <aside
            aria-label="스토리지 현황"
            className="lg:w-[240px] xl:w-[300px] shrink-0 bg-surface-container-lowest rounded-md lg:rounded-lg max-lg:border border-outline-variant/60 p-gutter-md xl:p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md lg:font-headline lg:text-headline-md text-on-surface">
                스토리지
              </h2>
              <div className="w-8 h-8 rounded-md bg-serenity-soft text-on-serenity-soft flex items-center justify-center shrink-0">
                <Icon name="storage" className="text-[18px]" />
              </div>
            </div>
            <div className="bg-surface-container-low rounded-md p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface-variant">
                  첨부 증빙 사용량
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  18.4 / 50 GB
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: "37%" }} />
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                전체 용량의 36.8% 사용 중
              </span>
            </div>
            <div
              role="note"
              className="rounded-md bg-warning-container/50 p-gutter-md flex items-start gap-gutter-sm"
            >
              <Icon name="folder_delete" className="text-[18px] text-warning mt-0.5 shrink-0" />
              <p className="font-body text-body-sm text-on-warning-container text-pretty tabular-nums">
                고아 파일 128개 · 1.4 GB (1시간 유예 경과)
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              dialog="orphan-cleanup"
              className="w-full gap-gutter-xs"
            >
              <Icon name="cleaning_services" className="text-[18px]" />
              고아 파일 정리
            </Button>
          </aside>
        }
      />
    </PageMain>
  );
}
