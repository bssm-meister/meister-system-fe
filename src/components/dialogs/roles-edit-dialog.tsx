"use client";

import { useState } from "react";
import { DELEGATION_LABELS } from "@/app/admin/users/accounts";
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

const delegationCodes = Object.keys(DELEGATION_LABELS) as DelegatedPermission[];
const positions: TeacherPosition[] = ["정담임", "부담임", "일반교사"];

export type RolesEditDialogData = {
  uuid: string;
  loginId: string;
  name: string;
  email: string | null;
  position: TeacherPosition;
  grade: number | null;
  class_no: number | null;
  delegated_permissions: DelegatedPermission[];
  onSaved?: () => void;
};

export default function RolesEditDialog() {
  const data = useDialogData<RolesEditDialogData>({
    uuid: "",
    loginId: "",
    name: "",
    email: null,
    position: "일반교사",
    grade: null,
    class_no: null,
    delegated_permissions: [],
  });
  const { close } = useDialog();
  const { year } = useAcademicYear();

  const [position, setPosition] = useState<TeacherPosition>(data.position);
  const [grade, setGrade] = useState(data.grade === null ? "" : String(data.grade));
  const [classNo, setClassNo] = useState(data.class_no === null ? "" : String(data.class_no));
  const [selectedPermissions, setSelectedPermissions] = useState(data.delegated_permissions);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRegularTeacher = position === "일반교사";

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

    let gradeNum: number | null = null;
    let classNum: number | null = null;

    if (!isRegularTeacher) {
      gradeNum = Number(grade);
      classNum = Number(classNo);
      if (!Number.isInteger(gradeNum) || gradeNum < 1 || gradeNum > 3) {
        setError("담임을 맡은 학년을 1~3으로 입력해 주세요.");
        return;
      }
      if (!Number.isInteger(classNum) || classNum < 1 || classNum > 127) {
        setError("담임을 맡은 반을 숫자로 입력해 주세요.");
        return;
      }
    }

    setIsSaving(true);
    try {
      await adminApi.updateTeacherRole(data.uuid, {
        year,
        position,
        grade: isRegularTeacher ? null : gradeNum,
        class_no: isRegularTeacher ? null : classNum,
        delegated_permissions: selectedPermissions,
      });
      data.onSaved?.();
      close();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "직책과 권한을 저장하지 못했습니다.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogFrame
      labelledBy="teacher-role-title"
      describedBy="teacher-role-desc"
      busy={isSaving}
      className="max-w-[560px]"
    >
      <DialogHeader
        titleId="teacher-role-title"
        title="직책과 맡은 권한"
        descriptionId="teacher-role-desc"
        description={`${year}학년도의 담임 직책과 권한으로 저장합니다`}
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
          {isRegularTeacher ? null : (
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
                  required
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="1~3"
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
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
                  required
                  value={classNo}
                  onChange={(e) => setClassNo(e.target.value)}
                  className="w-full min-h-11 px-gutter-md py-gutter-sm rounded-md border border-outline-variant/60 bg-surface-container-lowest font-title text-title-md text-on-surface tabular-nums focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          )}
          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="font-label text-label-md text-on-surface mb-1">맡은 권한</legend>
            <div className="divide-y divide-outline-variant/40 border-t border-outline-variant/40">
              {delegationCodes.map((code) => (
                <label
                  key={code}
                  className="min-h-11 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(code)}
                    onChange={() => togglePermission(code)}
                    className="rounded-xs border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="font-body text-body-md text-on-surface">
                    {DELEGATION_LABELS[code]}
                  </span>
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
