import { Button } from "@/components/ui/button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

const items = [
  { label: "강하늘 · 3104", caption: "증빙 28건" },
  { label: "오준서 · 3112", caption: "증빙 24건" },
  { label: "윤채원 · 3209", caption: "증빙 31건" },
];

export default function GraduateCleanupDialog() {
  return (
    <DialogFrame
      labelledBy="grad-cleanup-title"
      describedBy="grad-cleanup-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="grad-cleanup-title"
        title="졸업생 보관 만료 정리"
        descriptionId="grad-cleanup-desc"
        description="보관 기한이 지난 졸업생 계정과 증빙 자료를 정리합니다"
      />
      <DialogForm className="flex flex-col gap-gutter-md">
        <div className="rounded-md bg-primary-soft text-on-primary-soft px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
          <Icon name="inventory_2" className="text-[20px] text-primary shrink-0" />
          <span className="font-title text-title-md tabular-nums">
            보관 기간이 지난 졸업생 48명 · 증빙 파일 1,204개
          </span>
        </div>
        <div className="rounded-md bg-surface-container-lowest border border-outline-variant/40 divide-y divide-outline-variant/30">
          {items.map((item) => (
            <div
              key={item.label}
              className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-on-surface">{item.label}</span>
                <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                  2023학년도 졸업 · 보관 만료 2026.11.30
                </span>
              </div>
              <span className="font-label text-label-md text-on-surface-variant tabular-nums">
                {item.caption}
              </span>
            </div>
          ))}
        </div>
        <label className="rounded-md bg-surface-container-lowest border border-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer">
          <input
            type="checkbox"
            defaultChecked
            className="rounded border-outline-variant text-primary focus:ring-primary"
          />
          <span className="font-body text-body-md text-on-surface">
            정리 결과를 감사 로그에 남깁니다
          </span>
        </label>
        <div className="rounded-md bg-tertiary-container/60 text-on-tertiary-container px-gutter-md py-gutter-sm flex items-start gap-gutter-sm">
          <Icon name="info" className="text-[18px] shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-pretty tabular-nums">
            계정은 삭제 상태로 바뀌고 30일 뒤 영구 삭제할 수 있습니다.
          </p>
        </div>
        <DialogFooter>
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="delete_sweep" className="text-[18px]" />
            정리
          </Button>
        </DialogFooter>
      </DialogForm>
    </DialogFrame>
  );
}
