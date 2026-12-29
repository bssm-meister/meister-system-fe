"use client";

import { useEffect, useId, useState } from "react";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { ApiError, downloadWithTicket, fetchWithTicket } from "@/lib/api";
import type { DownloadTicket } from "@/lib/api/types";
import { Button } from "./button";
import { Icon } from "./icon";

/**
 * 화면에서 열어도 되는 형식. 서버가 알려 준 형식은 믿지 않고 확장자로 정한다.
 * SVG나 HTML은 안에 든 스크립트가 이 사이트의 권한으로 실행될 수 있어 넣지 않는다.
 */
const PREVIEW_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function previewType(name: string): string | null {
  const type = PREVIEW_TYPES[name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
  // 안드로이드 크롬처럼 PDF를 화면에 띄우지 못하는 브라우저도 있다.
  return type === "application/pdf" && !navigator.pdfViewerEnabled ? null : type;
}

type AttachmentFileProps = {
  /** 화면에 보일 파일 이름 */
  name: string;
  /** 이름에 확장자가 없을 때 형식을 알아낼 경로 */
  path?: string | null;
  /** 받을 때마다 1회용 티켓을 새로 발급받는다 */
  getTicket: () => Promise<DownloadTicket>;
};

/** 첨부파일 한 줄. 이미지와 PDF는 내려받지 않고 바로 볼 수 있다. */
export function AttachmentFile({ name, path, getTicket }: AttachmentFileProps) {
  const [busy, setBusy] = useState<"preview" | "download" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ url: string; type: string } | null>(null);
  const type = previewType(name) ?? previewType(path ?? "");

  useEffect(() => {
    if (!preview) return;
    return () => {
      URL.revokeObjectURL(preview.url);
      setPreview(null);
    };
  }, [preview]);

  async function run(kind: "preview" | "download", job: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await job();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "첨부파일을 불러오지 못했습니다.");
    } finally {
      setBusy(null);
    }
  }

  const download = () => void run("download", () => downloadWithTicket(getTicket, name));

  return (
    <div className="flex flex-col gap-gutter-xs">
      <div className="rounded-md bg-surface-container-low px-gutter-sm py-gutter-xs flex flex-wrap items-center justify-between gap-x-gutter-sm">
        <span className="min-w-0 min-h-10 flex items-center gap-gutter-xs font-body text-body-md text-on-surface">
          <Icon name="description" className="text-[18px] text-primary shrink-0" />
          <span className="min-w-0 break-all">{name}</span>
        </span>
        <span className="ml-auto flex items-center gap-gutter-xs">
          {type ? (
            <Button
              variant="text"
              size="compact"
              label="md"
              disabled={busy !== null}
              onClick={() =>
                void run("preview", async () => {
                  const { blob } = await fetchWithTicket(getTicket, name);
                  setPreview({ url: URL.createObjectURL(new Blob([blob], { type })), type });
                })
              }
            >
              {busy === "preview" ? "여는 중..." : "미리 보기"}
            </Button>
          ) : null}
          <Button
            variant="text"
            size="compact"
            label="md"
            disabled={busy !== null}
            onClick={download}
          >
            {busy === "download" ? "받는 중..." : "내려받기"}
          </Button>
        </span>
      </div>
      {error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      ) : null}
      {preview ? (
        <PreviewDialog
          name={name}
          {...preview}
          isDownloading={busy === "download"}
          onDownload={download}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}

function PreviewDialog({
  name,
  url,
  type,
  isDownloading,
  onDownload,
  onClose,
}: {
  name: string;
  url: string;
  type: string;
  isDownloading: boolean;
  onDownload: () => void;
  onClose: () => void;
}) {
  const titleId = useId();

  return (
    <DialogFrame labelledBy={titleId} onClose={onClose} className="max-w-[960px]">
      <DialogHeader titleId={titleId} title={<span className="break-all">{name}</span>} />
      {type === "application/pdf" ? (
        <iframe
          src={url}
          title={`${name} 미리 보기`}
          className="w-full h-[calc(100dvh-288px)] min-h-64 shrink-0 rounded-md bg-surface-container-lowest"
        />
      ) : (
        // 방금 받은 파일이라 next/image로 줄이거나 바꿀 수 없다.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={`첨부한 이미지 ${name}`}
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
      <DialogFooter>
        <Button variant="text" size="compact" pill disabled={isDownloading} onClick={onDownload}>
          {isDownloading ? "받는 중..." : "내려받기"}
        </Button>
        <Button size="md" pill closesDialog>
          닫기
        </Button>
      </DialogFooter>
    </DialogFrame>
  );
}
