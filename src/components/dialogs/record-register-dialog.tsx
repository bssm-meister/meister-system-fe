import { Button } from "@/components/ui/button";
import { DialogButton, DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogForm } from "@/components/dialogs/dialog-form";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { cn } from "@/lib/cn";

const columns = [
  { caption: "학생", className: "px-gutter-md" },
  { caption: "점수", className: "px-gutter-sm text-right" },
  { caption: "취득 내역", className: "px-gutter-sm" },
  { caption: "취득일", className: "px-gutter-md" },
];

const rows = [
  {
    student: "한소희 2112",
    value: "20",
    ariaLabel: "한소희 점수",
    value2: "2026 교내 해커톤 우수상",
    ariaLabel2: "한소희 취득 내역",
    ariaLabel3: "한소희 취득일",
  },
  {
    student: "이도윤 2115",
    value: "20",
    ariaLabel: "이도윤 점수",
    value2: "2026 교내 해커톤 우수상",
    ariaLabel2: "이도윤 취득 내역",
    ariaLabel3: "이도윤 취득일",
  },
  {
    student: "김민준 2107",
    value: "15",
    ariaLabel: "김민준 점수",
    value2: "2026 교내 해커톤 장려상",
    ariaLabel2: "김민준 취득 내역",
    ariaLabel3: "김민준 취득일",
  },
];

export default function RecordRegisterDialog() {
  return (
    <DialogFrame
      labelledBy="direct-record-title"
      describedBy="direct-record-desc"
      className="max-w-[720px] p-gutter-lg gap-gutter-md"
    >
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1
            id="direct-record-title"
            className="font-headline text-headline-md text-on-surface text-balance"
          >
            임의 실적 직접 · 일괄 등록
          </h1>
          <p
            id="direct-record-desc"
            className="font-body text-body-md text-on-surface-variant text-pretty"
          >
            증빙 제출 없이 교사가 확인한 활동 실적을 학생에게 바로 부여합니다.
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
        <div className="flex flex-col gap-gutter-xs">
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rec-area" className="font-label text-label-md text-on-surface">
                인증 영역
              </label>
              <select
                id="rec-area"
                name="area"
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
                defaultValue="tech"
              >
                <option value="tech">전문기술역량</option>
                <option value="lang">외국어 능력</option>
                <option value="humanities">인문학적 소양</option>
                <option value="character">인성/직업의식</option>
                <option value="basic">직업기초능력</option>
              </select>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="rec-item" className="font-label text-label-md text-on-surface">
                평가 항목
              </label>
              <select
                id="rec-item"
                name="item"
                className="w-full min-h-10 px-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
                defaultValue="contest"
              >
                <option value="contest">교내·외 대회</option>
                <option value="cert">공인 자격증</option>
                <option value="project">캡스톤 프로젝트</option>
              </select>
            </div>
          </div>
          <div className="flex justify-start">
            <DialogButton
              dialog="temp-item-create"
              className="inline-flex items-center gap-gutter-xs py-gutter-xs rounded-sm text-primary font-label hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap"
            >
              <Icon name="note_add" className="text-[16px]" />
              <span className="font-label text-label-md">
                기준표에 없는 활동이면 일회용 임시 항목 만들기
              </span>
            </DialogButton>
          </div>
        </div>
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="student-search" className="font-label text-label-md text-on-surface">
              대상 학생
            </label>
            <div className="relative">
              <Icon
                name="search"
                className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              />
              <input
                id="student-search"
                type="search"
                placeholder="학번 또는 이름으로 학생 검색"
                className="w-full min-h-10 pl-10 pr-gutter-md py-gutter-xs rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors duration-state-change"
              />
            </div>
          </div>
          <div
            className="flex flex-wrap items-center gap-gutter-xs"
            role="group"
            aria-label="대상 학생 선택"
          >
            <ToggleChip label="한소희 2112" defaultPressed />
            <ToggleChip label="이도윤 2115" defaultPressed />
            <ToggleChip label="박서윤 2109" />
            <ToggleChip label="김민준 2107" defaultPressed />
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-md border border-outline-variant/50 overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead className="bg-surface-container-low/70 border-b border-outline-variant/40">
              <tr>
                {columns.map((item) => (
                  <th
                    key={item.caption}
                    scope="col"
                    className={cn(
                      "py-gutter-xs font-label text-label-md text-on-surface-variant whitespace-nowrap",
                      item.className,
                    )}
                  >
                    {item.caption}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {rows.map((item) => (
                <tr key={item.student}>
                  <td className="px-gutter-md py-gutter-xs font-title text-title-md text-on-surface whitespace-nowrap tabular-nums">
                    {item.student}
                  </td>
                  <td className="px-gutter-sm py-gutter-xs text-right">
                    <input
                      type="number"
                      defaultValue={item.value}
                      aria-label={item.ariaLabel}
                      className="w-16 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface text-right tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </td>
                  <td className="px-gutter-sm py-gutter-xs">
                    <input
                      type="text"
                      defaultValue={item.value2}
                      aria-label={item.ariaLabel2}
                      className="w-full px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </td>
                  <td className="px-gutter-md py-gutter-xs">
                    <input
                      type="text"
                      defaultValue="2026.11.18"
                      aria-label={item.ariaLabel3}
                      className="w-28 px-gutter-sm py-gutter-xs rounded-sm border border-outline-variant/50 bg-surface-container-low font-body text-body-sm text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div
          role="note"
          className="rounded-md bg-info-container/60 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-info mt-0.5 shrink-0" />
          <p className="font-body text-body-sm text-on-info-container text-pretty tabular-nums">
            등록하면 바로 인정완료(3)로 처리됩니다. 내가 등록한 실적은 나중에 직접 수정·삭제할 수
            있습니다.
          </p>
        </div>
        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <Button variant="text" size="compact" pill closesDialog>
            취소
          </Button>
          <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
            <Icon name="check_circle" className="text-[18px]" />
            <span className="font-label text-label-lg tabular-nums">3명 등록 · 인정</span>
          </Button>
        </footer>
      </DialogForm>
    </DialogFrame>
  );
}
