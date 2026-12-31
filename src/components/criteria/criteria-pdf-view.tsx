"use client";

import { useSyncExternalStore } from "react";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyCard } from "@/components/ui/list-card";
import { canPreview } from "@/components/ui/preview-dialog";
import { criteriaPdfName, findCriteriaPdf } from "@/lib/criteria-pdf";

const noSubscription = () => () => {};

/** 학교에서 나눠 준 세부 기준 PDF를 화면 안에 펼쳐 보인다. */
export function CriteriaPdfView({ year, grade }: { year: number; grade: number }) {
  // 서버에서는 브라우저를 알 수 없어 우선 볼 수 있다고 본다.
  const previewable = useSyncExternalStore(
    noSubscription,
    () => canPreview("application/pdf"),
    () => true,
  );
  const pdf = findCriteriaPdf(year, grade);
  if (!pdf) {
    return (
      <EmptyCard>
        {year}학년도 {grade}학년 세부 기준 PDF가 없습니다.
      </EmptyCard>
    );
  }

  const title = `${year}학년도 ${grade}학년 세부 기준`;
  return (
    <Card aria-label={title} className="gap-gutter-md">
      <CardHeader title={title}>
        <div className="flex flex-wrap gap-gutter-xs">
          <a
            href={pdf.url}
            target="_blank"
            rel="noopener"
            className={buttonClass({ variant: "secondary", size: "compact" })}
          >
            새 창에서 보기
          </a>
          <a
            href={pdf.url}
            download={criteriaPdfName(pdf)}
            className={buttonClass({ variant: "secondary", size: "compact" })}
          >
            내려받기
          </a>
        </div>
      </CardHeader>
      {previewable ? (
        <iframe
          key={pdf.url}
          // 옆의 쪽 목록을 접고 폭에 맞춰 글자를 크게 보인다.
          src={`${pdf.url}#navpanes=0&view=FitH`}
          title={`${title} PDF`}
          className="w-full h-[calc(100dvh-7rem)] min-h-96 rounded-md bg-surface-container"
        />
      ) : (
        <p className="font-body text-body-lg text-on-surface-variant break-keep">
          이 브라우저에서는 PDF를 바로 볼 수 없습니다. 새 창에서 열거나 내려받아 주세요.
        </p>
      )}
    </Card>
  );
}
