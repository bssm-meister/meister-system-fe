import { DialogCloseButton } from "@/components/dialogs/dialog-button";
import { DialogFrame } from "@/components/dialogs/dialog-frame";
import { Icon } from "@/components/ui/icon";

export default function TermsViewDialog() {
  return (
    <DialogFrame
      padded={false}
      labelledBy="dialog-terms-title"
      className="max-w-[640px] bg-surface-container-low!"
    >
      <header className="px-gutter-lg pt-gutter-lg pb-gutter-md border-b border-outline-variant/50 flex items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-0.5">
          <h2 id="dialog-terms-title" className="font-title text-title-lg text-on-surface">
            이용약관
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
            버전 2026-12-21
          </p>
        </div>
        <DialogCloseButton
          aria-label="닫기"
          className="w-9 h-9 rounded-full inline-flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Icon name="close" className="text-[20px]" />
        </DialogCloseButton>
      </header>
      <div className="max-h-[480px] overflow-y-auto px-gutter-lg py-gutter-md flex flex-col gap-gutter-md bg-surface-container-lowest">
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제1조 (목적)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            이 약관은 부산소프트웨어마이스터고등학교(이하 &quot;학교&quot;)가 운영하는 마이스터
            인증제 시스템(이하 &quot;서비스&quot;)의 이용 조건 및 절차, 학교와 이용자 간의 권리·의무
            및 책임 사항을 규정함을 목적으로 합니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제2조 (정의)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            이 약관에서 사용하는 용어의 정의는 다음과 같습니다. &quot;이용자&quot;란 학교로부터 초대
            코드 또는 관리자 승인을 받아 서비스에 가입한 재학생, 교사 및 관리자를 말합니다.
            &quot;증빙 자료&quot;란 마이스터 인증제 영역별 기준에 따라 이용자가 등록하는 파일과
            기록을 말합니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제3조 (약관의 효력 및 변경)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            이 약관은 서비스 화면에 게시하여 공지함으로써 효력이 발생합니다. 학교는 학칙 또는 관련
            법령의 변경에 따라 약관을 개정할 수 있으며, 변경 시 시행일 7일 전부터 서비스 내
            공지사항을 통해 안내합니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제4조 (회원가입)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            회원가입은 학교가 발급한 유효한 가입 코드 입력, 학교 이메일 인증 및 약관 동의를 거쳐
            완료됩니다. 타인의 명의를 도용하거나 허위 정보를 기재한 경우 계정 생성이 제한되거나
            취소될 수 있습니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제5조 (계정 관리)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            이용자는 자신의 아이디와 비밀번호를 안전하게 관리할 책임이 있으며, 제3자에게 계정을
            양도하거나 대여할 수 없습니다. 계정 도용이나 보안 침해가 의심되는 경우 즉시 담임교사
            또는 시스템 관리자에게 알려야 합니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제6조 (실적 증빙 제출)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            학생은 실제 활동에 근거한 정확한 증빙 자료만을 제출해야 하며, 위조·변조된 자료를
            등록해서는 안 됩니다. 제출된 증빙은 담당 교사의 심사와 인증위원회 심의를 거쳐 최종
            점수로 확정됩니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제7조 (서비스 이용 제한)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            학교는 이용자가 약관을 위반하거나 시스템의 정상적인 운영을 방해하는 경우, 사전 통지 후
            서비스 이용을 일시 정지하거나 계정을 제한할 수 있습니다. 졸업 또는 전출 등 학적 변동이
            발생한 경우 보관 기간 경과 후 관련 규정에 따라 계정이 정리됩니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">제8조 (책임의 한계)</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
            학교는 천재지변, 시스템 정기 점검 또는 외부 연동 장애 등 불가항력적인 사유로 발생한
            서비스 중단에 대해 책임을 지지 않습니다. 다만 장애 발생 시 신속히 복구하고 이용자에게
            안내하기 위해 노력합니다.
          </p>
        </section>
        <hr className="border-outline-variant/40" />
        <section className="flex flex-col gap-1">
          <h3 className="font-title text-title-md text-on-surface">부칙</h3>
          <p className="font-body text-body-md text-on-surface-variant leading-relaxed tabular-nums">
            이 약관은 2026년 12월 21일부터 시행합니다.
          </p>
        </section>
      </div>
      <footer className="px-gutter-lg py-gutter-md border-t border-outline-variant/50 flex items-center justify-end gap-gutter-sm">
        <DialogCloseButton className="h-10 px-4 rounded-sm text-primary hover:bg-surface-container transition-colors whitespace-nowrap">
          <span className="font-label text-label-lg">닫기</span>
        </DialogCloseButton>
        <DialogCloseButton className="h-10 px-5 rounded-sm bg-primary text-on-primary hover:bg-primary/90 transition-colors whitespace-nowrap">
          <span className="font-label text-label-lg">동의하고 닫기</span>
        </DialogCloseButton>
      </footer>
    </DialogFrame>
  );
}
