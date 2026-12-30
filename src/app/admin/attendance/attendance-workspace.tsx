"use client";

import { useState } from "react";
import NeisAttendanceImportDialog from "@/components/dialogs/neis-attendance-import-dialog";
import { PageTitle } from "@/components/shell/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { AttendanceListSection } from "../import/attendance-list-section";

export function AttendanceWorkspace() {
  const [attendanceVersion, setAttendanceVersion] = useState(0);
  const [openUpload, setOpenUpload] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <PageTitle>출결 등록</PageTitle>
        <Button
          variant="primary"
          size="compact"
          aria-haspopup="dialog"
          onClick={() => setOpenUpload(true)}
          className="gap-gutter-xs"
        >
          <Icon name="upload_file" className="text-[18px]" />
          출결상황 올리기
        </Button>
      </div>

      <Card aria-label="출결 등록 안내" className="gap-gutter-sm">
        <CardHeader title="출결 등록 및 점수 반영 안내" />
        <p className="font-body text-body-sm text-on-surface-variant">
          나이스 학교생활기록부 출결상황(`.xlsx`) 파일을 올리면 출결 기록이 저장되며,{" "}
          <strong className="font-title text-on-surface">인성/직업의식</strong> 영역의 출결 점수에 자동
          반영됩니다. 기본 점수와 감점은 관리자가 &lsquo;봉사시간 기준&rsquo;에서 입학년도별로 정한 배점을
          따릅니다. 1·2학기 구분 없이 새 파일을 올리면 해당 학년도·학생의 기존 출결 기록이 새 파일
          기준으로 덮어쓰기됩니다.
        </p>
      </Card>

      <AttendanceListSection version={attendanceVersion} />

      {openUpload ? (
        <NeisAttendanceImportDialog
          onClose={() => setOpenUpload(false)}
          onImported={() => setAttendanceVersion((prev) => prev + 1)}
        />
      ) : null}
    </>
  );
}
