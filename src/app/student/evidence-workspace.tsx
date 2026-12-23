"use client";

import { useState } from "react";
import { DialogButton } from "@/components/dialogs/dialog-button";
import { PageMain, SidePanel } from "@/components/shell/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { StaticForm } from "@/components/ui/static-form";
import { SelectableRow, EmptyRow } from "@/components/ui/table-rows";
import { cn } from "@/lib/cn";
import { evidences, toEvidenceDetail } from "./certification";

const columns: Array<{
  caption: string;
  className?: string;
  ariaSort?: React.AriaAttributes["aria-sort"];
}> = [
  { caption: "영역" },
  { caption: "증빙 항목", ariaSort: "none" },
  { caption: "상태", ariaSort: "ascending" },
  { caption: "예상/인정 점수", className: "text-right" },
  { caption: "제출일", className: "text-right" },
  { caption: "상세", className: "text-right" },
];

const submitSteps = ["영역 선택", "실적·파일", "최종 확인"];

function EvidenceMeta({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-label text-label-md text-on-surface-variant">{caption}</div>
      <div className="mt-0.5 flex items-center gap-gutter-xs">{children}</div>
    </div>
  );
}

/** 데스크톱의 제출 내역 표와, 고른 증빙의 상세·신규 제출을 오가는 오른쪽 패널 */
export function EvidenceWorkspace({ children }: { children: React.ReactNode }) {
  const [area, setArea] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState(evidences[0]);
  const [mode, setMode] = useState<"detail" | "submit">("detail");

  const visibleRows = evidences.filter(
    (row) => (!area || row.area === area) && (!status || row.status === status),
  );

  return (
    <>
      <PageMain>
        {children}
        <section aria-label="증빙 제출 내역" className="flex flex-col gap-gutter-sm max-lg:hidden">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">내 증빙 제출 내역</h2>
              <span className="font-label text-label-lg text-primary tabular-nums">
                {visibleRows.length}건
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <select
                aria-label="영역 필터"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
              >
                <option value="">전체 영역</option>
                <option>전공·직무</option>
                <option>외국어</option>
                <option>인성·봉사</option>
                <option>독서·인문</option>
                <option>기초학력</option>
              </select>
              <select
                aria-label="상태 필터"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="px-gutter-md py-gutter-xs rounded-md border-0 bg-surface-container-lowest font-body text-body-sm text-on-surface focus:ring-2 focus:ring-primary/40"
              >
                <option value="">전체 상태</option>
                <option>재제출요청</option>
                <option>검토중</option>
                <option>제출완료</option>
                <option>인정완료</option>
                <option>이의신청</option>
                <option>반려</option>
              </select>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-lg overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead className="bg-surface-container-low/50 border-b border-outline-variant/40">
                <tr>
                  {columns.map((item) => (
                    <th
                      key={item.caption}
                      scope="col"
                      className={cn(
                        "px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant",
                        item.className,
                      )}
                      aria-sort={item.ariaSort}
                    >
                      {item.caption}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {visibleRows.map((item) => (
                  <SelectableRow
                    key={item.item}
                    selected={item === selected}
                    onSelect={() => {
                      setSelected(item);
                      setMode("detail");
                    }}
                  >
                    <td className="px-gutter-md py-gutter-md font-body text-body-md text-on-surface-variant whitespace-nowrap">
                      {item.area}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface">
                      {item.item}
                    </td>
                    <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                      <Badge tone={item.statusTone}>{item.status}</Badge>
                    </td>
                    <td className="px-gutter-md py-gutter-md font-title text-title-md text-on-surface text-right tabular-nums whitespace-nowrap">
                      {item.score}
                    </td>
                    <td className="px-gutter-md py-gutter-md font-body text-body-sm text-on-surface-variant text-right tabular-nums whitespace-nowrap">
                      {item.submittedAt}
                    </td>
                    <td className="px-gutter-md py-gutter-md text-right whitespace-nowrap">
                      <DialogButton
                        dialog="evidence-detail"
                        dialogData={toEvidenceDetail(item)}
                        className="font-label text-label-lg text-primary hover:underline"
                      >
                        상세 보기
                      </DialogButton>
                    </td>
                  </SelectableRow>
                ))}
                {visibleRows.length === 0 ? (
                  <EmptyRow colSpan={6}>조건에 맞는 증빙이 없습니다.</EmptyRow>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </PageMain>
      <SidePanel label="상세 및 증빙 제출 패널" className="lg:w-[400px] max-lg:hidden">
        {mode === "detail" ? (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant">
                  증빙 상세 정보
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface">{selected.item}</h2>
              </div>
              <button
                type="button"
                aria-label="새 증빙 제출로 전환"
                onClick={() => setMode("submit")}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-primary bg-primary-soft hover:bg-primary-soft/80 transition-colors duration-state-change shrink-0"
              >
                <Icon name="add" className="text-[20px]" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-gutter-md bg-surface-container-low rounded-lg p-gutter-md">
              <EvidenceMeta caption="인증 영역">
                <span className="font-title text-title-md text-on-surface">{selected.area}</span>
              </EvidenceMeta>
              <EvidenceMeta caption="배점 / 유형">
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {selected.score}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant bg-surface-container-lowest px-gutter-xs rounded-xs">
                  FIXED
                </span>
              </EvidenceMeta>
              <EvidenceMeta caption="제출일">
                <span className="font-body text-body-md text-on-surface tabular-nums">
                  {selected.submittedAt}
                </span>
              </EvidenceMeta>
              <EvidenceMeta caption="현재 상태">
                <Badge tone={selected.statusTone}>{selected.status}</Badge>
              </EvidenceMeta>
            </div>
            {selected.status === "재제출요청" ? (
              <div className="rounded-lg bg-warning-container/70 p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-xs text-on-warning-container">
                  <Icon name="info" className="text-[18px]" />
                  <span className="font-label text-label-lg">담당 교사 보완 요청 사유</span>
                </div>
                <p className="font-body text-body-md text-on-warning-container leading-relaxed">
                  첨부된 이미지 하단의 자격번호 및 발급일자가 흐리게 촬영되었습니다. 선명한 PDF 또는
                  고해상도 스캔본으로 재제출해 주세요. (심사자: 박지훈 정담임)
                </p>
              </div>
            ) : null}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                첨부 증빙 파일
              </span>
              <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-surface-container-low">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="w-8 h-8 rounded-sm bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <Icon name="description" className="text-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-body text-body-md text-on-surface truncate">
                      {selected.fileName}
                    </div>
                    <div className="font-label text-label-md text-on-surface-variant tabular-nums">
                      1.4 MB
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="font-label text-label-md text-primary hover:underline shrink-0"
                >
                  미리보기
                </button>
              </div>
            </div>
            <div className="flex items-center gap-gutter-sm pt-gutter-md border-t border-outline-variant/40">
              <Button
                variant="neutral"
                size="compact"
                className="flex-1"
                dialog="evidence-resubmit"
              >
                증빙 재제출
              </Button>
              <DialogButton
                dialog="appeal-create"
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container text-on-surface font-label hover:bg-surface-container-high transition-colors duration-state-change"
              >
                <span className="font-label text-label-lg">이의신청</span>
              </DialogButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-sm pb-gutter-md border-b border-outline-variant/40">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-primary">신규 증빙 등록</span>
                <h2 className="font-headline text-headline-lg text-on-surface">증빙 자료 제출</h2>
              </div>
              <button
                type="button"
                aria-label="상세 보기로 돌아가기"
                onClick={() => setMode("detail")}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-on-surface-variant hover:bg-surface-container-low"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <ol aria-label="제출 단계" className="grid grid-cols-3 gap-gutter-xs">
              {submitSteps.map((step, index) => (
                <li
                  key={step}
                  aria-current={index === 0 ? "step" : undefined}
                  className="flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center gap-gutter-xs">
                    <span
                      className={cn(
                        "w-6 h-6 rounded-full inline-flex items-center justify-center font-label text-label-md tabular-nums",
                        index === 0
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-high text-on-surface-variant",
                      )}
                    >
                      {index + 1}
                    </span>
                    {index < submitSteps.length - 1 ? (
                      <span
                        className={cn(
                          "flex-1 h-0.5",
                          index === 0 ? "bg-primary" : "bg-outline-variant/50",
                        )}
                      />
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      "font-label text-label-md",
                      index === 0 ? "text-on-surface" : "text-on-surface-variant",
                    )}
                  >
                    {step}
                  </span>
                </li>
              ))}
            </ol>
            <StaticForm className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="f-area" className="font-label text-label-md text-on-surface">
                  인증 영역
                </label>
                <select
                  id="f-area"
                  className="w-full rounded-md border border-outline-variant/50 bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                >
                  <option>전공·직무 역량 (최대 250점)</option>
                  <option>외국어·글로벌 (최대 150점)</option>
                  <option>인성·봉사 (최대 200점)</option>
                  <option>독서·인문 (최대 150점)</option>
                  <option>기초학력·자기계발 (최대 150점)</option>
                </select>
                <span className="font-body text-body-sm text-on-surface-variant">
                  해당 실적이 속하는 공식 영역을 선택하세요.
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="f-title" className="font-label text-label-md text-on-surface">
                  증빙 항목명
                </label>
                <input
                  id="f-title"
                  type="text"
                  defaultValue="정보처리기능사 자격증 사본"
                  className="w-full rounded-md border border-outline-variant/50 bg-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-primary focus:ring-primary"
                />
                <span className="font-body text-body-sm text-on-surface-variant">
                  자격증·대회명 등 공식 명칭을 입력하세요.
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">증빙 파일 첨부</span>
                <label
                  htmlFor="f-file"
                  className="border border-dashed border-outline-variant rounded-md bg-surface-container-low p-gutter-md text-center flex flex-col items-center gap-gutter-xs cursor-pointer"
                >
                  <Icon name="cloud_upload" className="text-[24px] text-primary" />
                  <span className="font-body text-body-sm text-on-surface">
                    PDF, JPG, PNG (최대 10MB)
                  </span>
                  <input id="f-file" type="file" className="sr-only" />
                </label>
                <span className="font-body text-body-sm text-on-surface-variant">
                  성명과 발급일이 식별되도록 첨부해 주세요.
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => setMode("detail")}
                  className="px-gutter-md py-gutter-sm min-h-10 rounded-md bg-surface-container text-on-surface font-label text-label-lg hover:bg-surface-container-high"
                >
                  취소
                </button>
                <Button variant="neutral" size="compact" type="submit" className="flex-1">
                  제출 완료
                </Button>
              </div>
            </StaticForm>
          </div>
        )}
        <div className="rounded-lg bg-info-container/60 p-gutter-md flex items-start gap-gutter-sm">
          <Icon name="schedule" className="text-[18px] text-info mt-0.5" />
          <p className="font-body text-body-sm text-on-info-container">
            2026 학년도 2학기 정기 인증 심사 마감까지 <strong>12일</strong> 남았습니다.
          </p>
        </div>
      </SidePanel>
    </>
  );
}
