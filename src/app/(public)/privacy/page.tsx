import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "개인정보처리방침" };

const collected = [
  { target: "학생", items: "이름, 이메일, 아이디, 학번" },
  { target: "교사", items: "이름, 이메일, 아이디" },
  { target: "공통", items: "증빙 파일, 접속 기록" },
];

const sections: Array<{ id: string; title: string; text: string; extra?: React.ReactNode }> = [
  {
    id: "sec-1",
    title: "1. 수집하는 개인정보 항목",
    text: "학교는 마이스터 인증제 서비스 제공을 위해 아래와 같은 최소한의 개인정보를 수집하고 있습니다.",
    extra: <CollectedItems />,
  },
  {
    id: "sec-2",
    title: "2. 수집·이용 목적",
    text: "수집한 개인정보는 본인 확인 및 계정 관리, 마이스터 인증제 영역별 실적 심사·집계, 봉사시간·상벌점 관리 및 졸업 인증서 발급 목적에 한하여 이용합니다.",
  },
  {
    id: "sec-3",
    title: "3. 보유 및 이용 기간",
    text: "개인정보는 재학 기간 및 법령상 보존 의무 기간 동안 안전하게 보관하며, 수집 및 이용 목적이 달성된 이후에는 지체 없이 파기합니다.",
    extra: <RetentionNote />,
  },
  {
    id: "sec-4",
    title: "4. 제3자 제공",
    text: "학교는 정보주체의 동의가 있거나 관련 법령에 특별한 규정이 있는 경우를 제외하고 개인정보를 제3자에게 제공하지 않습니다.",
  },
  {
    id: "sec-5",
    title: "5. 처리 위탁",
    text: "학교는 원활한 서비스 운영을 위해 필요한 경우 위탁 계약을 체결하여 관리·감독하며, 위탁 시 본 방침을 통해 지체 없이 공개합니다.",
  },
  {
    id: "sec-6",
    title: "6. 정보주체의 권리",
    text: "이용자는 언제든지 마이페이지 또는 담당 부서를 통해 자신의 개인정보 열람, 정정, 삭제 및 처리 정지를 요청할 수 있습니다.",
  },
  {
    id: "sec-7",
    title: "7. 파기 절차",
    text: "보유 기간이 경과하거나 처리 목적이 달성된 전자적 파일은 복구할 수 없는 기술적 방법을 사용하여 영구 삭제합니다.",
  },
  {
    id: "sec-8",
    title: "8. 개인정보 보호책임자",
    text: "개인정보 처리와 관련한 문의 및 권리 행사는 아래의 개인정보 보호책임자에게 연락해 주시기 바랍니다.",
    extra: <PrivacyOfficer />,
  },
];

const toc = sections.map(({ id, title }) => ({ id, label: title }));

export default function PrivacyPage() {
  return (
    <LegalPage title="개인정보처리방침" versionLabel="방침 버전" toc={toc}>
      {sections.map(({ id, title, text, extra }) => (
        <LegalSection key={id} id={id} title={title} text={text}>
          {extra}
        </LegalSection>
      ))}
    </LegalPage>
  );
}

function RequiredBadge() {
  return (
    <span className="font-label text-label-md px-2 py-0.5 rounded-sm bg-primary-soft text-on-primary-soft">
      필수
    </span>
  );
}

function CollectedItems() {
  return (
    <>
      <div className="overflow-hidden rounded-md border border-outline-variant/50 bg-surface-container-lowest max-lg:hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant/50 font-label text-label-md text-on-surface-variant">
              <th scope="col" className="px-gutter-md py-3 w-28">
                구분
              </th>
              <th scope="col" className="px-gutter-md py-3">
                항목
              </th>
              <th scope="col" className="px-gutter-md py-3 w-28 text-right">
                필수 여부
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/40 font-body text-body-md text-on-surface">
            {collected.map(({ target, items }) => (
              <tr key={target}>
                <td className="px-gutter-md py-3">{target}</td>
                <td className="px-gutter-md py-3">{items}</td>
                <td className="px-gutter-md py-3 text-right">
                  <RequiredBadge />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-gutter-sm lg:hidden">
        {collected.map(({ target, items }) => (
          <li
            key={target}
            className="rounded-md bg-surface-container-low border border-outline-variant/50 p-gutter-md flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-md text-on-surface">{target}</span>
              <RequiredBadge />
            </div>
            <p className="font-body text-body-md text-on-surface-variant">{items}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

function RetentionNote() {
  return (
    <div
      role="note"
      className="rounded-md bg-secondary-container/60 p-gutter-md flex items-center gap-gutter-sm"
    >
      <Icon name="info" className="text-[20px] text-secondary shrink-0" />
      <span className="font-body text-body-md text-on-secondary-container">
        졸업 후 정리 기간이 지나면 파기합니다
      </span>
    </div>
  );
}

function PrivacyOfficer() {
  return (
    <div className="rounded-md bg-surface-container-low p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
      <div className="flex items-center gap-gutter-sm">
        <div className="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">
          <Icon name="shield_person" className="text-[20px]" />
        </div>
        <div className="flex flex-col">
          <span className="font-title text-title-md text-on-surface">개인정보 보호책임자</span>
          <span className="font-body text-body-sm lg:text-body-md text-on-surface-variant">
            부산소프트웨어마이스터고등학교 마이스터부
          </span>
        </div>
      </div>
      <a
        href="mailto:privacy@school.example"
        className="font-mono text-mono-sm text-primary hover:underline"
      >
        privacy@school.example
      </a>
    </div>
  );
}
