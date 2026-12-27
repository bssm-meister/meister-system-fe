"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter, DialogFrame, DialogHeader } from "@/components/dialogs/dialog-frame";
import { useDialog, useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  adminApi,
  ApiError,
  useAcademicYear,
  type DelegatedPermission,
  type TeacherPosition,
} from "@/lib/api";
import type { TeacherRoleView } from "@/lib/api/endpoints/admin";

const delegations: Array<{ label: string; code: DelegatedPermission }> = [
  { label: "실적 Excel 업로드", code: "EXCEL_UPLOAD" },
  { label: "2단계 일괄 확정", code: "BATCH_CONFIRM" },
  { label: "인증위원회 심의", code: "COMMITTEE_DELIBERATE" },
  { label: "벌점 알림 수신", code: "DEMERIT_ALERT_RECEIVER" },
];

const positions: TeacherPosition[] = ["정담임", "부담임", "일반교사"];

export type RolesEditDialogData = {
  uuid?: string;
  loginId: string;
  name: string;
  email: string | null;
  position?: TeacherPosition | null;
  grade?: number | null;
  class_no?: number | null;
  classroom?: string;
  delegated_permissions?: DelegatedPermission[];
  delegations?: string[];
  year?: number | null;
  onSaved?: (updated: TeacherRoleView) => void;
};

const fallbackData: RolesEditDialogData = {
  loginId: "",
  name: "교사",
  email: null,
  position: "일반교사",
  grade: null,
  class_no: null,
  delegated_permissions: [],
};

function parseClassroom(classroom?: string): { grade: string; classNo: string } {
  const match = classroom?.match(/(\d+)\s*학년\s*(\d+)\s*반/);
  return { grade: match?.[1] ?? "", classNo: match?.[2] ?? "" };
}

function initialPermissions(data: RolesEditDialogData): DelegatedPermission[] {
  if (Array.isArray(data.delegated_permissions)) {
    return data.delegated_permissions;
  }
  const byLabel = new Map(delegations.map((d) => [d.label, d.code]));
  const result: DelegatedPermission[] = [];
  for (const item of data.delegations ?? []) {
    const matched =
      byLabel.get(item) ?? (delegations.find((d) => d.code === item)?.code as DelegatedPermission | undefined);
    if (matched && !result.includes(matched)) result.push(matched);
  }
  return result;
}

export default function RolesEditDialog() {
  const data = useDialogData<RolesEditDialogData>(fallbackData);
  const { close } = useDialog();
  const { year: activeYear } = useAcademicYear();

  const parsedClass = parseClassroom(data.classroom);
  const initialPosition: TeacherPosition =
    data.position && positions.includes(data.position) ? data.position : "일반교사";

  const [position, setPosition] = useState<TeacherPosition>(initialPosition);
  const [grade, setGrade] = useState<string>(
    initialPosition === "일반교사"
      ? ""
      : data.grade != null
        ? String(data.grade)
        : parsedClass.grade,
  );
  const [classNo, setClassNo] = useState<string>(
    initialPosition === "일반교사"
      ? ""
      : data.class_no != null
        ? String(data.class_no)
        : parsedClass.classNo,
  );
  const [selectedPermissions, setSelectedPermissions] = useState<DelegatedPermission[]>(() =>
    initialPermissions(data),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegularTeacher = position === "일반교사";
  const targetYear = data.year ?? activeYear;

  function handlePositionChange(index: number) {
    const next = positions[index] ?? "일반교사";
    setPosition(next);
    setError(null);
    if (next === "일반교사") {
      setGrade("");
      setClassNo("");
    }
  }

  function togglePermission(code: DelegatedPermission) {
    setSelectedPermissions((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    setError(null);

    if (!data.uuid) {
      setError("대상 교사 UUID 정보가 없습니다. 목록을 새로고침한 뒤 다시 시도해 주세요.");
      return;
    }

    let gradeNum: number | null = null;
    let classNum: number | null = null;

    if (!isRegularTeacher) {
      gradeNum = Number(grade);
      classNum = Number(classNo);
      if (!Number.isInteger(gradeNum) || gradeNum < 1 || gradeNum > 3) {
        setError("정담임/부담임은 학년(1~3)을 입력해야 합니다.");
        return;
      }
      if (!Number.isInteger(classNum) || classNum < 1 || classNum > 127) {
        setError("정담임/부담임은 반(1~127)을 입력해야 합니다.");
        return;
      }
    }

    setIsSaving(true);
    try {
      const updated = await adminApi.updateTeacherRole(data.uuid, {
        year: targetYear,
        position,
        grade: isRegularTeacher ? null : gradeNum,
        class_no: isRegularTeacher ? null : classNum,
        delegated_permissions: selectedPermissions,
      });
      data.onSaved?.(updated);
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "직책 및 위임 권한 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="teacher-role-title"
      describedBy="teacher-role-desc"
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="teacher-role-title"
        title="직책 · 위임 권한"
        descriptionId="teacher-role-desc"
        description={`${targetYear}학년도 기준 교사의 담임 직책과 위임 권한을 설정합니다`}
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
                {data.name[0] ?? "교"}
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
              교사
            </Badge>
          </div>
          <SegmentedControl
            label="교사 직책"
            defaultIndex={positions.indexOf(position)}
            items={positions.map((label) => ({ label }))}
            onChange={handlePositionChange}
          />
          <div className="grid grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="role-grade" className="font-label text-label-md text-on-surface">
                학년
              </label>
              <input
                id="role-grade"
                name="grade"
                type="number"
                min={1}
                max={3}
                disabled={isRegularTeacher}
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder={isRegularTeacher ? "지정 불가" : "1~3"}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="role-class" className="font-label text-label-md text-on-surface">
                반
              </label>
              <input
                id="role-class"
                name="class_no"
                type="number"
                min={1}
                max={127}
                disabled={isRegularTeacher}
                value={classNo}
                onChange={(e) => setClassNo(e.target.value)}
                placeholder={isRegularTeacher ? "지정 불가" : "1~127"}
                className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed"
              />
            </div>
          </div>
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">위임 권한</legend>
            <div className="divide-y divide-outline-variant/40 border-t border-outline-variant/40">
              {delegations.map(({ label, code }) => (
                <label
                  key={code}
                  className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md cursor-pointer"
                >
                  <div className="flex items-center gap-gutter-sm">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.includes(code)}
                      onChange={() => togglePermission(code)}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                    <span className="font-body text-body-md text-on-surface">{label}</span>
                  </div>
                  <span className="font-mono text-mono-sm text-on-surface-variant">{code}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <DialogFooter>
            <Button variant="text" size="compact" pill closesDialog>
              취소
            </Button>
            <Button variant="primary" size="md" pill type="submit" className="gap-gutter-sm">
              <Icon name="save" className="text-[18px]" />
              {isSaving ? "저장 중..." : "저장"}
            </Button>
          </DialogFooter>
        </fieldset>
      </form>
    </DialogFrame>
  );
}
