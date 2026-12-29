"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { adminApi, ApiError, useAcademicYear } from "@/lib/api";

export type StudentPlacementDialogData = {
  uuid: string;
  loginId: string;
  name: string;
  email: string | null;
  grade: number | null;
  class_no: number | null;
  number: number | null;
  onSaved?: () => void;
};

const inputClass =
  "w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-body text-body-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20";

export default function StudentPlacementDialog() {
  const data = useDialogData<StudentPlacementDialogData>({
    uuid: "",
    loginId: "",
    name: "",
    email: null,
    grade: null,
    class_no: null,
    number: null,
  });
  const { close } = useDialog();
  const { year } = useAcademicYear();

  const [grade, setGrade] = useState(data.grade === null ? "" : String(data.grade));
  const [classNo, setClassNo] = useState(data.class_no === null ? "" : String(data.class_no));
  const [number, setNumber] = useState(data.number === null ? "" : String(data.number));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);

    const gradeNum = Number(grade);
    const classNum = Number(classNo);
    const numberNum = Number(number);

    if (!Number.isInteger(gradeNum) || gradeNum < 1 || gradeNum > 3) {
      setError("학년을 1~3으로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(classNum) || classNum < 1 || classNum > 127) {
      setError("반을 1~127 사이 숫자로 입력해 주세요.");
      return;
    }
    if (!Number.isInteger(numberNum) || numberNum < 1 || numberNum > 127) {
      setError("번호를 1~127 사이 숫자로 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    try {
      await adminApi.updateStudentPlacement(data.uuid, {
        year,
        grade: gradeNum,
        class_no: classNum,
        number: numberNum,
      });
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "학생 학년·반·번호를 저장하지 못했습니다.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="student-placement-title"
      describedBy="student-placement-desc"
      busy={isSaving}
      className="max-w-[520px]"
    >
      <DialogHeader
        titleId="student-placement-title"
        title="학반번호 바꾸기"
        descriptionId="student-placement-desc"
        description={`${year}학년도 학생의 학년·반·번호를 수정합니다.`}
      />
      <form
        aria-busy={isSaving}
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-gutter-md"
      >
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-error-container text-error font-body text-body-sm"
          >
            <Icon name="error" className="text-[18px] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
        ) : null}
        <fieldset disabled={isSaving} className="contents">
          <div className="pb-gutter-md border-b border-outline-variant/40 flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-md shrink-0">
                {data.name[0] ?? "학"}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md text-on-surface truncate">
                  {data.name}
                </span>
                <span className="font-label text-label-md text-on-surface-variant truncate">
                  {data.loginId}
                  {data.email ? ` · ${data.email}` : ""}
                </span>
              </div>
            </div>
            <Badge tone="serenity" className="shrink-0">
              학생
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="placement-grade" className="font-label text-label-md text-on-surface">
                학년
              </label>
              <input
                id="placement-grade"
                type="number"
                min={1}
                max={3}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="1~3"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="placement-class" className="font-label text-label-md text-on-surface">
                반
              </label>
              <input
                id="placement-class"
                type="number"
                min={1}
                max={127}
                value={classNo}
                onChange={(e) => setClassNo(e.target.value)}
                placeholder="반"
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="placement-number" className="font-label text-label-md text-on-surface">
                번호
              </label>
              <input
                id="placement-number"
                type="number"
                min={1}
                max={127}
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="번호"
                className={inputClass}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="check_circle" className="text-[18px]" />
              {isSaving ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}
