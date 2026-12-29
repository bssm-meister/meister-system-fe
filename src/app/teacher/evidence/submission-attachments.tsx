import { AttachmentFile } from "@/components/ui/attachment-file";
import { Icon } from "@/components/ui/icon";
import { submissionsApi } from "@/lib/api";
import type { SubmissionDetailView } from "@/lib/api/endpoints/submissions";

/** 학생이 낸 파일과 링크. 한 건씩 심사할 때와 일괄 확정할 때 함께 쓴다. */
export function SubmissionAttachments({ detail }: { detail: SubmissionDetailView }) {
  const isWebLink = detail.link_url ? /^https?:\/\//i.test(detail.link_url) : false;

  return (
    <section className="flex flex-col gap-gutter-xs">
      <h3 className="font-label text-label-md text-on-surface-variant">첨부파일</h3>
      {detail.file_path ? (
        <AttachmentFile
          name={detail.original_filename ?? "첨부파일"}
          path={detail.file_path}
          getTicket={() => submissionsApi.issueDownloadTicket(detail.submission_id)}
        />
      ) : (
        <p className="font-body text-body-md text-on-surface">첨부한 파일이 없습니다.</p>
      )}
      {detail.link_url ? (
        isWebLink ? (
          <a
            href={detail.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start min-h-10 inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:underline"
          >
            <Icon name="open_in_new" className="text-[16px]" />
            학생이 낸 링크 새 창으로 열기
          </a>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant break-all">
            학생이 낸 링크: {detail.link_url}
          </p>
        )
      ) : null}
    </section>
  );
}
