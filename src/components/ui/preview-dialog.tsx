"use client";

import { useId } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Button } from "./button";
import { Icon } from "./icon";

const PDF = "application/pdf";

/** 안드로이드 크롬처럼 PDF를 화면에 띄우지 못하는 브라우저도 있다. */
export function canPreview(type: string) {
  return type !== PDF || navigator.pdfViewerEnabled;
}

type PreviewDialogProps = {
  title: string;
  url: string;
  type: string;
  /** 이미지를 대신할 설명 */
  alt?: string;
  /** 내려받는 버튼이나 링크 */
  download: React.ReactNode;
  onClose: () => void;
};

/** PDF나 이미지를 내려받지 않고 크게 보여 주는 창 */
export function PreviewDialog({ title, url, type, alt, download, onClose }: PreviewDialogProps) {
  const titleId = useId();

  return (
    <DialogFrame labelledBy={titleId} onClose={onClose} className="max-w-[960px]">
      <DialogHeader titleId={titleId} title={<span className="break-keep wrap-anywhere">{title}</span>} />
      {!canPreview(type) ? (
        <p className="font-body text-body-md text-on-surface-variant break-keep">
          이 브라우저에서는 PDF를 바로 볼 수 없습니다. 내려받아서 열어 주세요.
        </p>
      ) : (
        <>
          {type === PDF ? (
            <iframe
              src={url}
              title={`${title} 미리 보기`}
              className="w-full h-[calc(100dvh-288px)] min-h-64 shrink-0 rounded-md bg-surface-container-lowest"
            />
          ) : (
            // 방금 받은 파일이라 next/image로 줄이거나 바꿀 수 없다.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt={alt ?? title}
              className="max-w-full max-h-[calc(100dvh-288px)] min-h-0 self-center object-contain rounded-md"
            />
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener"
            className="self-start min-h-10 inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:underline rounded-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Icon name="open_in_new" className="text-[16px]" />새 창에서 크게 보기
          </a>
        </>
      )}
      <DialogFooter>
        {download}
        <Button size="md" pill closesDialog>
          닫기
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}
