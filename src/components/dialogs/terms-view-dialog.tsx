"use client";

import { useState } from "react";
import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { useDialogData } from "@/components/dialogs/dialog-provider";
import { Icon } from "@/components/ui/icon";

type TermsDialogData = {
  type?: "terms" | "privacy";
};

const POLICY_DOCS = {
  terms: {
    title: "이용약관",
    versions: [
      {
        version: "2026-12-21",
        label: "버전 2026-12-21 (현행)",
        sections: [
          {
            title: "제1조 (목적)",
            text: '이 약관은 부산소프트웨어마이스터고등학교(이하 "학교")가 운영하는 마이스터 인증제 시스템(이하 "서비스")의 이용 조건 및 절차, 학교와 이용자 간의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다.',
          },
          {
            title: "제2조 (정의)",
            text: '이 약관에서 사용하는 용어의 정의는 다음과 같습니다. "이용자"란 학교로부터 초대 코드 또는 관리자 승인을 받아 서비스에 가입한 재학생, 교사 및 관리자를 말합니다. "증빙 자료"란 마이스터 인증제 영역별 기준에 따라 이용자가 등록하는 파일과 기록을 말합니다.',
          },
          {
            title: "제3조 (약관의 효력 및 변경)",
            text: "이 약관은 서비스 화면에 게시하여 공지함으로써 효력이 발생합니다. 학교는 학칙 또는 관련 법령의 변경에 따라 약관을 개정할 수 있으며, 변경 시 시행일 7일 전부터 서비스 내 공지사항을 통해 안내합니다.",
          },
          {
            title: "제4조 (회원가입)",
            text: "회원가입은 학교가 발급한 유효한 가입 코드 입력, 학교 이메일 인증 및 약관 동의를 거쳐 완료됩니다. 타인의 명의를 도용하거나 허위 정보를 기재한 경우 계정 생성이 제한되거나 취소될 수 있습니다.",
          },
          {
            title: "제5조 (계정 관리)",
            text: "이용자는 자신의 아이디와 비밀번호를 안전하게 관리할 책임이 있으며, 제3자에게 계정을 양도하거나 대여할 수 없습니다. 계정 도용이나 보안 침해가 의심되는 경우 즉시 담임교사 또는 시스템 관리자에게 알려야 합니다.",
          },
          {
            title: "제6조 (실적 증빙 제출)",
            text: "학생은 실제 활동에 근거한 정확한 증빙 자료만을 제출해야 하며, 위조·변조된 자료를 등록해서는 안 됩니다. 제출된 증빙은 담당 교사의 심사와 인증위원회 심의를 거쳐 최종 점수로 확정됩니다.",
          },
          {
            title: "제7조 (서비스 이용 제한)",
            text: "학교는 이용자가 약관을 위반하거나 시스템의 정상적인 운영을 방해하는 경우, 사전 통지 후 서비스 이용을 일시 정지하거나 계정을 제한할 수 있습니다.",
          },
          {
            title: "부칙",
            text: "이 약관은 2026년 12월 21일부터 시행합니다.",
          },
        ],
      },
      {
        version: "2025-03-01",
        label: "버전 2025-03-01 (이전)",
        sections: null,
      },
    ],
  },
  privacy: {
    title: "개인정보처리방침",
    versions: [
      {
        version: "2026-12-21",
        label: "버전 2026-12-21 (현행)",
        sections: [
          {
            title: "1. 수집하는 개인정보 항목",
            text: "학생(이름, 이메일, 아이디, 학번), 교사(이름, 이메일, 아이디), 공통(증빙 파일, 접속 기록)을 최소한으로 수집합니다.",
          },
          {
            title: "2. 수집·이용 목적",
            text: "본인 확인 및 계정 관리, 마이스터 인증제 영역별 실적 심사·집계, 봉사시간·상벌점 관리 및 졸업 인증서 발급에 이용합니다.",
          },
          {
            title: "3. 보유 및 이용 기간",
            text: "재학 기간 및 법령상 보존 의무 기간 동안 보관하며, 목적이 달성되면 지체 없이 파기합니다.",
          },
          {
            title: "4. 제3자 제공",
            text: "정보주체의 동의가 있거나 관련 법령에 특별한 규정이 있는 경우를 제외하고 제3자에게 제공하지 않습니다.",
          },
          {
            title: "5. 정보주체의 권리",
            text: "언제든지 마이페이지 또는 담당 부서를 통해 열람, 정정, 삭제 및 처리 정지를 요청할 수 있습니다.",
          },
        ],
      },
      {
        version: "2025-03-01",
        label: "버전 2025-03-01 (이전)",
        sections: null,
      },
    ],
  },
} as const;

export default function TermsViewDialog() {
  const data = useDialogData<TermsDialogData>({ type: "terms" });
  const doc = POLICY_DOCS[data.type === "privacy" ? "privacy" : "terms"];
  const [selectedVersion, setSelectedVersion] = useState<string>(doc.versions[0].version);
  const current = doc.versions.find((v) => v.version === selectedVersion) ?? doc.versions[0];

  return (
    <DialogFrame
      padded={false}
      labelledBy="dialog-terms-title"
      className="max-w-[640px] bg-surface-container-low!"
    >
      <header className="px-gutter-lg pt-gutter-lg pb-gutter-md border-b border-outline-variant/50 flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-1 min-w-0">
          <h2 id="dialog-terms-title" className="font-title text-title-lg text-on-surface">
            {doc.title}
          </h2>
          <select
            aria-label={`${doc.title} 버전 선택`}
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="h-9 pl-2 pr-6 rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-sm text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            {doc.versions.map((v) => (
              <option key={v.version} value={v.version}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="max-h-[480px] overflow-y-auto px-gutter-lg py-gutter-md flex flex-col gap-gutter-md bg-surface-container-lowest">
        <div
          role="note"
          className="rounded-md bg-secondary-container/60 px-gutter-md py-gutter-sm flex items-start gap-gutter-sm"
        >
          <Icon name="info" className="text-[18px] text-secondary shrink-0 mt-0.5" />
          <p className="font-body text-body-sm text-on-secondary-container">
            {current.sections
              ? "현재 서버에 별도 약관 조회 API가 없어 내장된 현행 문서를 표시합니다."
              : "선택한 이전 버전의 본문은 현재 서버에서 제공되지 않습니다."}
          </p>
        </div>
        {current.sections ? (
          current.sections.map((section, idx) => (
            <div key={section.title} className="flex flex-col gap-gutter-md">
              {idx > 0 ? <hr className="border-outline-variant/40" /> : null}
              <section className="flex flex-col gap-1">
                <h3 className="font-title text-title-md text-on-surface">{section.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                  {section.text}
                </p>
              </section>
            </div>
          ))
        ) : (
          <p className="font-body text-body-md text-on-surface-variant py-gutter-md text-center">
            선택한 버전의 본문을 불러올 수 없습니다.
          </p>
        )}
      </div>
      <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant/50 flex items-center justify-end gap-gutter-sm">
        <DialogCloseButton className="h-10 px-4 rounded-sm text-primary hover:bg-surface-container transition-colors whitespace-nowrap">
          <span className="font-label text-label-lg">닫기</span>
        </DialogCloseButton>
        <DialogCloseButton className="h-10 px-5 rounded-sm bg-primary text-on-primary hover:bg-primary/90 transition-colors whitespace-nowrap">
          <span className="font-label text-label-lg">확인</span>
        </DialogCloseButton>
      </footer>
    </DialogFrame>
  );
}
