"use client";

import { useState } from "react";
import { TableOfContents } from "@/components/legal/table-of-contents";
import { Icon } from "@/components/ui/icon";

type PolicyArticle = {
  id: string;
  label: string;
  title: string;
  text: string;
};

type PolicyVersion = {
  version: string;
  label: string;
  effectiveDate: string;
  articles: PolicyArticle[] | null;
  note?: string;
};

const HISTORY_REPO_URL = "https://github.com/bssm-meister/Privacy-ToS";

const VERSIONS: PolicyVersion[] = [
  {
    version: "2027-01-01",
    label: "버전 2027-01-01 (예정)",
    effectiveDate: "2027년 1월 1일(예정)",
    articles: [
      {
        id: "art-1",
        label: "제1조 목적",
        title: "제1조 (목적)",
        text: '이 약관은 부산소프트웨어마이스터고등학교(이하 "학교")가 운영하는 마이스터 인증제 시스템(이하 "서비스")의 이용 조건 및 절차, 학교와 이용자 간의 권리·의무 및 책임 사항을 규정함을 목적으로 합니다.',
      },
      {
        id: "art-2",
        label: "제2조 정의",
        title: "제2조 (정의)",
        text: '이 약관에서 사용하는 용어의 정의는 다음과 같습니다. "이용자"란 학교 명단 대조, 초대 코드 또는 관리자 등록 코드를 통해 서비스에 가입한 재학생, 교사 및 관리자를 말합니다. "증빙 자료"란 마이스터 인증제 영역별 기준에 따라 이용자가 등록하는 파일과 기록을 말합니다.',
      },
      {
        id: "art-3",
        label: "제3조 약관의 효력 및 변경",
        title: "제3조 (약관의 효력 및 변경)",
        text: "이 약관은 서비스 화면에 게시하여 공지함으로써 효력이 발생합니다. 학교는 학칙 또는 관련 법령의 변경에 따라 약관을 개정할 수 있으며, 변경 시 시행일 7일 전부터 서비스 내 공지사항을 통해 안내합니다.",
      },
      {
        id: "art-4",
        label: "제4조 회원가입",
        title: "제4조 (회원가입)",
        text: "회원가입은 사전 등록된 학적·교원 명단 확인(또는 유효한 초대 코드·관리자 등록 코드 입력), 학교 이메일 인증 및 약관 동의를 거쳐 완료됩니다. 타인의 명의를 도용하거나 허위 정보를 기재한 경우 계정 생성이 제한되거나 취소될 수 있습니다.",
      },
      {
        id: "art-5",
        label: "제5조 계정 관리",
        title: "제5조 (계정 관리)",
        text: "이용자는 자신의 아이디와 비밀번호를 안전하게 관리할 책임이 있으며, 제3자에게 계정을 양도하거나 대여할 수 없습니다. 계정 도용이나 보안 침해가 의심되는 경우 즉시 담임교사 또는 시스템 관리자에게 알려야 합니다.",
      },
      {
        id: "art-6",
        label: "제6조 실적 증빙 제출",
        title: "제6조 (실적 증빙 제출)",
        text: "학생은 실제 활동에 근거한 정확한 증빙 자료만을 제출해야 하며, 위조·변조된 자료를 등록해서는 안 됩니다. 제출된 증빙은 담당 교사의 심사와 인증위원회 심의를 거쳐 최종 점수로 확정됩니다.",
      },
      {
        id: "art-7",
        label: "제7조 서비스 이용 제한",
        title: "제7조 (서비스 이용 제한)",
        text: "학교는 이용자가 약관을 위반하거나 시스템의 정상적인 운영을 방해하는 경우, 사전 통지 후 서비스 이용을 일시 정지하거나 계정을 제한할 수 있습니다. 졸업 또는 전출 등 학적 변동이 발생한 경우 보관 기간 경과 후 관련 규정에 따라 계정이 정리됩니다.",
      },
      {
        id: "art-8",
        label: "제8조 책임의 한계",
        title: "제8조 (책임의 한계)",
        text: "학교는 천재지변, 시스템 정기 점검 또는 외부 연동 장애 등 불가항력적인 사유로 발생한 서비스 중단에 대해 책임을 지지 않습니다. 다만 장애 발생 시 신속히 복구하고 이용자에게 안내하기 위해 노력합니다.",
      },
      {
        id: "art-add",
        label: "부칙",
        title: "부칙",
        text: "이 약관은 2027년 1월 1일부터 시행합니다.",
      },
    ],
  },
  {
    version: "2025-03-01",
    label: "버전 2025-03-01 (이전)",
    effectiveDate: "2025년 3월 1일",
    articles: null,
    note: "이전 버전의 약관 본문은 서버 API 연동이 준비되는 대로 제공될 예정입니다. 필요 시 학교 마이스터부로 문의해 주세요.",
  },
];

export function TermsViewer() {
  const [selectedVersion, setSelectedVersion] = useState(VERSIONS[0].version);
  const current = VERSIONS.find((v) => v.version === selectedVersion) ?? VERSIONS[0];
  const toc = current.articles?.map(({ id, label }) => ({ id, label })) ?? [];

  return (
    <main className="flex-1 w-full max-w-[1040px] mx-auto px-mobile-margin py-gutter-lg lg:px-page-margin lg:py-gutter-xl">
      <div className="flex items-start gap-gutter-xl">
        <aside className="w-60 shrink-0 sticky top-24 rounded-md bg-surface-container-low p-gutter-md flex flex-col gap-gutter-xs max-lg:hidden">
          <span className="font-label text-label-md text-on-surface-variant px-2 pb-1">목차</span>
          {toc.length > 0 ? (
            <TableOfContents items={toc} />
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant px-2">목차 없음</p>
          )}
        </aside>
        <article className="w-[720px] max-w-full flex flex-col gap-gutter-lg max-lg:mx-auto">
          <header className="pb-gutter-md lg:pb-gutter-lg border-b border-outline-variant/50 flex flex-col gap-gutter-sm lg:gap-gutter-md">
            <div className="flex flex-col gap-gutter-md lg:flex-row lg:items-center lg:justify-between">
              <h1 className="font-headline text-headline-lg text-on-surface">이용약관</h1>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-variant lg:sr-only">
                  약관 버전
                </span>
                <select
                  value={selectedVersion}
                  onChange={(e) => setSelectedVersion(e.target.value)}
                  className="h-11 lg:h-10 pl-gutter-md lg:pl-3 pr-8 rounded-md lg:rounded-sm border border-outline-variant bg-surface-container-lowest font-body text-body-md text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {VERSIONS.map((v) => (
                    <option key={v.version} value={v.version}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
              시행일 {current.effectiveDate} ·{" "}
              <a
                href={HISTORY_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                개정 이력 (GitHub)
              </a>
            </p>
            {current.note ? (
              <div
                role="note"
                className="rounded-md bg-secondary-container/60 p-gutter-sm lg:p-gutter-md flex items-start gap-gutter-sm"
              >
                <Icon name="info" className="text-[18px] text-secondary shrink-0 mt-0.5" />
                <span className="font-body text-body-sm text-on-secondary-container">
                  {current.note}
                </span>
              </div>
            ) : null}
          </header>
          {toc.length > 0 ? (
            <details className="group rounded-md bg-surface-container-low border border-outline-variant/50 lg:hidden">
              <summary className="px-gutter-md py-gutter-sm flex items-center justify-between cursor-pointer list-none rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                <span className="font-title text-title-md text-on-surface">목차 보기</span>
                <Icon
                  name="expand_more"
                  className="text-[20px] text-on-surface-variant transition-transform duration-state-change group-open:rotate-180"
                />
              </summary>
              <div className="px-gutter-sm pb-gutter-sm pt-gutter-xs border-t border-outline-variant/40">
                <TableOfContents items={toc} />
              </div>
            </details>
          ) : null}
          {current.articles ? (
            <div className="flex flex-col gap-gutter-lg divide-y divide-outline-variant/40 [&>*+*]:pt-gutter-lg">
              {current.articles.map(({ id, title, text }) => (
                <section
                  key={id}
                  id={id}
                  className="flex flex-col gap-gutter-sm scroll-mt-14 lg:scroll-mt-16"
                >
                  <h2 className="font-title text-title-lg text-on-surface">{title}</h2>
                  <p className="font-body text-body-md lg:text-body-lg leading-relaxed! text-on-surface-variant lg:text-on-surface tabular-nums">
                    {text}
                  </p>
                </section>
              ))}
            </div>
          ) : (
            <div className="rounded-md bg-surface-container-low border border-outline-variant/50 p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
              <Icon name="description" className="text-[32px] text-on-surface-variant" />
              <p className="font-title text-title-md text-on-surface">
                선택한 버전의 본문을 불러올 수 없습니다
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                현재 서버에서 이전 버전 약관 조회 API가 제공되지 않습니다.
              </p>
            </div>
          )}
        </article>
      </div>
    </main>
  );
}
