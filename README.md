# aram

부산소프트웨어마이스터고등학교 마이스터 역량인증제 포털의 프론트엔드입니다. 학생은 증빙과 봉사시간을 제출하고, 교사는 심사하며, 관리자는 인증 기준과 명단을 관리합니다. 데이터는 별도의 백엔드 API(`/api/v2`)에서 받습니다.

## 실행

Node.js 20.9 이상이 필요합니다. 테스트를 돌리려면 22.18 이상이어야 합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 로그인하려면 백엔드가 `http://127.0.0.1:8000`에서 실행 중이어야 합니다. 다른 주소를 쓰려면 `BE_API_ORIGIN`을 지정합니다.

```bash
BE_API_ORIGIN=http://localhost:9000 npm run dev
```

| 명령            | 하는 일                                     |
| --------------- | ------------------------------------------- |
| `npm run dev`   | 개발 서버                                   |
| `npm run build` | 배포용 빌드. 타입 오류가 있으면 실패합니다. |
| `npm start`     | 빌드한 결과 실행                            |
| `npm run lint`  | 코드 검사                                   |
| `npm test`      | 로그인 유지, 목록 불러오기 등 공통 로직 테스트 |

## 환경 변수

모두 **빌드할 때 고정됩니다.** 실행할 때 바꿔도 적용되지 않습니다.

| 이름                       | 기본값                  | 설명                                                                 |
| -------------------------- | ----------------------- | -------------------------------------------------------------------- |
| `BE_API_ORIGIN`            | `http://127.0.0.1:8000` | `/api/v2` 요청을 넘길 백엔드 주소. 배포용 빌드에서는 꼭 지정합니다.  |
| `NEXT_PUBLIC_API_BASE_URL` | `/api/v2`               | 브라우저가 부르는 API 경로. 프록시를 쓰면 바꿀 필요가 없습니다.      |

```bash
docker build --build-arg BE_API_ORIGIN=https://api.example.com -t aram-frontend .
```

## 화면

| 구분   | 주소                                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 소개   | `/`                                                                                                                                                     |
| 인증   | `/?login=1`(처음 화면에 뜨는 로그인 창), `/signup`, `/signup/account`, `/forgot-password`, `/forgot-password/reset`, `/change-password`                                                |
| 공개   | `/terms`, `/privacy`                                                                                                                                    |
| 학생   | `/student`와 그 아래 `evidence`, `volunteer`, `points`, `ai`, `mypage`                                                                                  |
| 교사   | `/teacher`와 그 아래 `evidence`, `volunteer`, `students`, `students/[학생 번호]`, `points`, `ai`, `mypage`                                              |
| 관리자 | `/admin`과 그 아래 `criteria`, `promotion`, `users`, `points`, `volunteer`, `import`, `audit`, `ai`, `mypage`                                           |

로그인하지 않았거나 역할이 다르면 `RoleGuard`가 로그인 화면이나 `/forbidden`으로 보냅니다. 화면을 가릴 뿐이므로 실제 권한은 백엔드가 확인해야 합니다.

모든 화면은 데스크톱과 모바일(1024px 미만) 배치를 함께 가집니다. 다크 모드는 마이페이지에서 켭니다.

## 구조

- `src/app` 라우트. 그 화면에서만 쓰는 컴포넌트를 같은 폴더에 둡니다.
- `src/components/shell` 사이드바, 상단바, 모바일 하단 탭
- `src/components/dialogs` 다이얼로그. `registry.ts`에 등록한 이름으로 엽니다.
- `src/components/ui` 버튼, 배지, 탭 같은 공통 부품
- `src/lib/api` API 클라이언트, 로그인 상태, 학년도 상태
- `src/app/globals.css` 색, 글자, 간격 토큰

자주 쓰는 규칙은 다음과 같습니다.

- 다이얼로그는 `<Button dialog="이름">`이나 `useDialog().open("이름", { data, onSubmit })`으로 엽니다. 좁은 화면에서는 아래에서 올라오는 시트가 됩니다.
- 저장하는 다이얼로그에는 `DialogFrame`의 `busy`를 넘깁니다. 끝날 때까지 닫히지 않습니다.
- 저장이나 삭제에 성공하면 `notifyDataChanged("submissions")`처럼 알리고, 목록은 `useDataChanged`로 다시 불러옵니다.
- 개수를 세거나 검색하는 목록은 `fetchAllPages`로 끝까지 가져옵니다.
- 학년도나 필터에 따라 바뀌는 조회는 `useLatestRequest`로 늦게 온 응답을 버립니다.

## 보안에서 알아 둘 점

- 리프레시 토큰은 브라우저의 `localStorage`에 있습니다. 스크립트가 읽을 수 없게 하려면 백엔드가 `HttpOnly` 쿠키로 내려 주도록 바꿔야 합니다.
- `next.config.ts`에서 CSP를 설정합니다. 외부 스크립트, 글꼴, API 주소를 추가하면 그 주소도 함께 허용해야 합니다.
