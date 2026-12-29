import {
  SCORING_CODES,
  SCORING_TYPE_DESCRIPTIONS,
  SCORING_TYPE_LABELS,
} from "@/app/admin/criteria/areas";
import type { Role } from "@/lib/roles";

export type HelpSection = {
  title: string;
  /** 질문과 답, 또는 용어와 뜻 */
  items: Array<{ term: string; text: string }>;
};

const submissionStates: HelpSection = {
  title: "증빙 상태의 뜻",
  items: [
    { term: "심사 대기", text: "제출했고 선생님이 아직 보지 않았습니다." },
    { term: "심사 중", text: "선생님이 보고 있습니다. 결과는 아직 나오지 않았습니다." },
    { term: "인정완료", text: "선생님이 점수를 주었습니다. 총점에 더해집니다." },
    {
      term: "보완요청",
      text: "자료가 모자랍니다. 선생님 의견을 보고 고쳐서 다시 제출하면 됩니다.",
    },
    { term: "반려", text: "인정되지 않았습니다. 고쳐서 다시 제출하거나 이의신청할 수 있습니다." },
    { term: "이의신청", text: "학생이 결과를 다시 봐 달라고 요청했습니다." },
  ],
};

const certificationStates: HelpSection = {
  title: "인증 상태의 뜻",
  items: [
    { term: "달성", text: "이 학년도의 인증 기준을 채웠습니다." },
    { term: "미달성", text: "아직 기준에 모자란 영역이 있습니다." },
    { term: "판정 전", text: "심사가 끝나지 않은 증빙이 있어 달성 여부가 정해지지 않았습니다." },
  ],
};

const netDemerit = {
  term: "순벌점",
  text: "벌점에서 상점을 뺀 점수입니다. 예를 들어 벌점 12점에 상점 5점이면 순벌점은 7점입니다.",
};

const textSize = {
  term: "글자가 작아서 읽기 어려워요",
  text: "컴퓨터에서는 Ctrl(맥은 Command)과 + 키를 함께 누르면 화면이 커지고, 0 키를 함께 누르면 원래대로 돌아옵니다. 휴대폰에서는 브라우저 메뉴의 글자 크기나 확대 기능을 쓰세요.",
};

export const accountHelp: HelpSection = {
  title: "로그인과 계정",
  items: [
    {
      term: "아이디가 기억나지 않아요",
      text: "아이디 대신 학교 이메일로 로그인할 수 있습니다.",
    },
    {
      term: "비밀번호를 잊었어요",
      text: "로그인 창의 ‘비밀번호 찾기’를 누르고 학교 이메일을 적으세요. 이메일로 받은 인증번호를 넣으면 새 비밀번호를 정할 수 있습니다.",
    },
    {
      term: "계정이 없어요",
      text: "처음 화면의 ‘회원가입’에서 학번, 이름, 학교 이메일로 만듭니다. 학교에서 코드를 받았다면 코드로 가입할 수 있습니다.",
    },
    textSize,
  ],
};

export const helpTopics: Record<Role, HelpSection[]> = {
  student: [
    {
      title: "자주 묻는 질문",
      items: [
        {
          term: "증빙은 어떻게 내나요?",
          text: "‘증빙 제출’을 누르고 영역과 세부 항목을 고른 뒤, 활동명을 적고 파일이나 링크를 올리세요. 어떤 항목인지 모르겠으면 활동명을 적고 ‘AI 항목 추천’을 눌러 보세요.",
        },
        {
          term: "어떤 파일을 올릴 수 있나요?",
          text: "PDF와 이미지(JPG, PNG, WEBP)를 10MB까지 올릴 수 있습니다. 봉사활동 확인서는 PDF, JPG, PNG만 됩니다.",
        },
        {
          term: "보완 요청을 받았어요",
          text: "‘증빙 내역’에서 해당 증빙을 열어 선생님 의견을 읽고 ‘다시 제출’을 누르세요. 처음에 적은 내용이 그대로 채워져 있어 고칠 부분만 바꾸면 됩니다.",
        },
        {
          term: "심사 결과가 이상해요",
          text: "결과가 나온 뒤 7일 안에 한 번 이의신청할 수 있습니다. 증빙을 열고 ‘이의신청’을 눌러 이유를 적으세요.",
        },
        {
          term: "봉사활동 확인번호가 없어요",
          text: "봉사를 시작하기 전에 ‘사전 계획서’를 내고 승인받아야 합니다. 승인된 뒤에는 활동을 신청할 때 확인번호 대신 그 계획서를 고르면 됩니다.",
        },
        textSize,
      ],
    },
    submissionStates,
    {
      ...certificationStates,
      items: [...certificationStates.items, netDemerit],
    },
  ],
  teacher: [
    {
      title: "자주 묻는 질문",
      items: [
        {
          term: "증빙은 어떻게 심사하나요?",
          text: "‘증빙 심사’에서 증빙을 고르면 학생이 낸 설명과 첨부파일이 나옵니다. 승인하려면 점수를, 반려하거나 보완을 요청하려면 이유를 적으세요. 심사를 마치면 다음 증빙으로 넘어갑니다.",
        },
        {
          term: "심사하다가 다른 증빙을 봐도 되나요?",
          text: "네. 적던 점수와 의견은 남아 있고 목록에 ‘심사 작성 중’으로 표시됩니다. 저장된 것은 아니므로 창을 닫거나 새로 고치면 사라집니다.",
        },
        {
          term: "여러 건을 한 번에 확정하고 싶어요",
          text: "‘증빙 심사’의 ‘일괄 확정·위원회 심의’를 누르세요. 줄마다 ‘내용 보기’로 첨부파일을 확인하고 점수를 적을 수 있습니다. 권한을 받은 교사만 할 수 있습니다.",
        },
        {
          term: "이미 승인한 점수를 고칠 수 있나요?",
          text: "‘심사 완료’ 탭에서 증빙을 고르고 ‘점수 정정’을 누르세요. 고치는 이유를 함께 적어야 합니다.",
        },
        {
          term: "다른 교사가 준 상벌점을 고칠 수 없어요",
          text: "내가 부여한 내역만 고치거나 지울 수 있습니다. 부여한 교사에게 부탁하세요.",
        },
        {
          term: "휴대폰에서 봉사시간은 어디에 있나요?",
          text: "아래 메뉴의 ‘더보기’에 있습니다.",
        },
        textSize,
      ],
    },
    submissionStates,
    {
      ...certificationStates,
      items: [
        ...certificationStates.items,
        netDemerit,
        {
          term: "위원회 심의",
          text: "교사 확인이 끝난 실적을 인증위원회가 가결하거나 부결하는 절차입니다. 부결하면 반려로 바뀌고 점수가 0점이 됩니다.",
        },
      ],
    },
  ],
  admin: [
    {
      title: "자주 묻는 질문",
      items: [
        {
          term: "엑셀로 한꺼번에 등록하고 싶어요",
          text: "‘일괄 등록’에서 양식을 받아 채운 뒤 올리세요. 나이스에서 받은 파일은 고치지 않고 그대로 올리면 됩니다.",
        },
        {
          term: "실적 점수 양식의 student_id가 무엇인가요?",
          text: "학번이 아니라 이 시스템이 학생마다 붙인 번호입니다. ‘일괄 등록’의 ‘양식 받기’에서 ‘학생 번호 찾아보기’ 파일을 받으면 학번과 이름 옆에 적혀 있습니다.",
        },
        {
          term: "초기 비밀번호를 받지 못하고 창을 닫았어요",
          text: "초기 비밀번호는 다시 볼 수 없습니다. ‘사용자·명단’에서 그 사람을 열고 ‘비밀번호 초기화’를 누르면 임시 비밀번호가 나옵니다.",
        },
        textSize,
      ],
    },
    {
      title: "배점 유형의 뜻",
      items: SCORING_CODES.map((code) => ({
        term: SCORING_TYPE_LABELS[code],
        text: SCORING_TYPE_DESCRIPTIONS[code],
      })),
    },
    certificationStates,
  ],
};

/** 화면에서 해결하지 못했을 때 물어볼 사람 */
export const helpContacts: Record<Role | "guest", string> = {
  guest: "그래도 로그인할 수 없으면 학생은 담임 선생님께, 교사는 시스템 관리자에게 알려 주세요.",
  student: "여기에 없는 내용은 담임 선생님께 여쭤보세요. 보고 있던 화면을 함께 보여 드리면 빠릅니다.",
  teacher: "여기에 없는 내용은 시스템 관리자에게 알려 주세요. 보고 있던 화면을 함께 보내면 빠릅니다.",
  admin: "화면에 오류 문구가 나왔다면 그 문구와 시각을 적어 개발 담당자에게 알려 주세요.",
};
