# 마이스터 역량인증제 포털

부산소프트웨어마이스터고등학교 마이스터 역량인증제 포털의 화면입니다. Stitch 프로젝트 "Remix of 마이스터 역량인증제 포털"을 Next.js로 옮겼습니다. 서버나 데이터베이스는 연결되어 있지 않고, 모든 값은 예시 데이터입니다.

## 실행

Node.js 20.9 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 배포용으로 확인하려면 `npm run build` 다음 `npm start`를 실행합니다.

## 로그인 예시

비밀번호는 비어 있지만 않으면 아무 값이나 됩니다.

| 아이디  | 역할             | 이동하는 화면 |
| ------- | ---------------- | ------------- |
| `2114`  | 학생 (김서연)    | `/student`    |
| `t_lsy` | 교사 (이서연)    | `/teacher`    |
| `admin` | 관리자           | `/admin`      |

접근 제한은 없어서 주소를 직접 입력해도 화면이 열립니다.

## 화면

| 구분 | 주소                                                                                                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 인증 | `/login`, `/signup`, `/signup/account`, `/forgot-password`, `/forgot-password/reset`, `/change-password`                                                                          |
| 공개 | `/terms`, `/privacy`                                                                                                                                                              |
| 학생 | `/student`, `/student/evidence`, `/student/volunteer`, `/student/points`, `/student/ai`, `/student/mypage`                                                                        |
| 교사 | `/teacher`, `/teacher/evidence`, `/teacher/volunteer`, `/teacher/students`, `/teacher/students/2107`, `/teacher/points`, `/teacher/ai`, `/teacher/mypage`                         |
| 관리 | `/admin`, `/admin/criteria`, `/admin/promotion`, `/admin/users`, `/admin/import`, `/admin/audit`, `/admin/ai`, `/admin/mypage`                                                    |
| 오류 | `/forbidden`(403), 없는 주소(404)                                                                                                                                                 |

모든 화면은 데스크톱과 모바일(1024px 미만) 배치를 함께 가집니다. 다크 모드는 마이페이지에서 켭니다.

## 구조

- `src/app` 라우트. 페이지마다 쓰는 데이터와 상호작용 컴포넌트를 같은 폴더에 둡니다.
- `src/components/shell` 사이드바, 상단 바, 모바일 하단 탭
- `src/components/dialogs` 다이얼로그. `registry.ts`에 등록한 이름으로 엽니다.
- `src/components/ui` 버튼, 배지, 탭 같은 공통 부품
- `src/app/globals.css` 색, 글자, 간격 토큰

다이얼로그는 `<Button dialog="이름">`이나 `useDialog().open("이름", { data, onSubmit })`으로 엽니다. 좁은 화면에서는 아래에서 올라오는 시트가 됩니다.

## 아직 연결되지 않은 것

- 저장한 내용은 새로고침하면 처음 값으로 돌아갑니다. 다크 모드 설정만 브라우저에 남습니다.
- `session-expired`(로그인 만료) 다이얼로그는 만들어 두었지만 여는 곳이 없습니다. 실제 인증을 붙일 때 `open("session-expired")`를 호출하면 됩니다.
- 상단 검색, 학년도 필터, 약관 버전 선택, 파일 열기와 양식 받기, 인증서 인쇄는 모양만 있습니다.
