import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export default function EvidenceResubmitDialog() {
  return (
    <DialogFrame
      labelledBy="sub-resubmit-title"
      describedBy="sub-resubmit-desc"
      className="max-w-[560px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="sub-resubmit-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            보완 재제출
          </h1>
          <p
            id="sub-resubmit-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            보완 요청 사유를 확인하고 수정된 증빙 파일을 다시 올립니다
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full text-on-surface-variant hover:bg-surface-container-highest transition-colors duration-state-change focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="rounded-md bg-error-container text-on-error-container p-gutter-md flex items-start gap-gutter-sm">
          <p className="font-body text-body-md text-pretty">
            점수 확인 페이지가 잘려 있습니다. 전체 성적표를 다시 올려 주세요. — 이서연
          </p>
        </div>
        <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-md text-on-surface-variant">
              외국어 능력 › 공인 어학
            </span>
            <span className="font-title text-title-md text-on-surface">TOEIC 성적표 (2회차)</span>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              활동일 2026.11.20
            </span>
          </div>
          <Badge tone="warning" className="shrink-0">
            보완 필요
          </Badge>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-on-surface">새 증빙 파일</span>
          <div className="rounded-md bg-surface-container-lowest border border-outline-variant/60 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-sm bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                <Icon name="description" className="text-[20px]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-on-surface">
                  TOEIC_2회차_전체.pdf
                </span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  2.4MB · 업로드 준비 완료
                </span>
              </div>
            </div>
            <Button variant="text" size="sm" pill label="md" className="gap-gutter-xs shrink-0">
              <Icon name="upload_file" className="text-[16px]" />
              파일 변경
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="resubmit-memo" className="font-label text-label-md text-on-surface">
            메모
          </label>
          <textarea
            id="resubmit-memo"
            rows={2}
            className="w-full px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 resize-none"
            defaultValue="전체 성적표 페이지가 모두 포함되도록 다시 스캔하여 첨부했습니다."
          />
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="send" className="text-[18px]" />
            다시 제출
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}
