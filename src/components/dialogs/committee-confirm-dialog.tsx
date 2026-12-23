import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { RadioCard } from "@/components/ui/radio-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/cn";

const items: Array<{ caption: string; content: React.ReactNode; className?: string }> = [
  {
    caption: "선택한 실적",
    content: <span className="font-title text-title-md text-on-surface tabular-nums">24건</span>,
  },
  {
    caption: "대상 학급",
    content: (
      <span className="font-title text-title-md text-on-surface tabular-nums">2학년 1·2·3반</span>
    ),
  },
  {
    caption: "현재 단계",
    content: (
      <Badge tone="success" className="whitespace-nowrap tabular-nums">
        3 · 인정완료
      </Badge>
    ),
    className: "items-start",
  },
];

export default function CommitteeConfirmDialog() {
  return (
    <DialogFrame
      labelledBy="committee-dialog-title"
      describedBy="committee-dialog-desc"
      className="max-w-[640px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="committee-dialog-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            인증위원회 심의 확정
          </h1>
          <p
            id="committee-dialog-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            관리자와 심의 권한을 위임받은 교사만 할 수 있습니다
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
        <SegmentedControl
          label="심의 단계 선택"
          defaultIndex={1}
          size="lg"
          items={[{ label: "2단계 일괄 확정" }, { label: "3단계 인증위 심의" }]}
        />
        <section
          aria-label="심의 대상 요약"
          className="rounded-md bg-surface-container-lowest border border-outline-variant/40 p-gutter-md grid grid-cols-3 gap-gutter-md"
        >
          {items.map((item) => (
            <div key={item.caption} className={cn("flex flex-col gap-gutter-xs", item.className)}>
              <span className="font-label text-label-md text-on-surface-variant">
                {item.caption}
              </span>
              {item.content}
            </div>
          ))}
        </section>
        <fieldset className="flex flex-col gap-gutter-xs">
          <legend className="font-label text-label-md text-on-surface mb-1">심의 의결</legend>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <RadioCard name="committee-decision" value="pass" label="가결" defaultChecked />
            <RadioCard name="committee-decision" value="reject" label="부결" />
          </div>
        </fieldset>
        <div className="flex flex-col gap-gutter-xs">
          <label htmlFor="committee-minutes" className="font-label text-label-md text-on-surface">
            회의록 요약
          </label>
          <input
            id="committee-minutes"
            name="minutes"
            type="text"
            defaultValue="제1회 마이스터인증위원회 정기심의 원안 가결"
            className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
          />
        </div>
        <div
          role="alert"
          className="rounded-md bg-error-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <p className="font-body text-body-sm text-on-error-container text-pretty tabular-nums">
            가결하면 실적이 7 · 심의 완료로 바뀌고 삭제할 수 없습니다. 다음 단계는 학교장
            수여(8)입니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="gavel" className="text-[18px]" />
            심의 확정
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}
