# 배터리 수리 의뢰 서비스 디자인 변경 기록

- 변경 날짜: 2026-12-11 (KST)
- 저장소: MayDayCom/mayday-battery-service
- 운영 브랜치: main
- 이전 전체 저장소 스냅샷 커밋: `97887898beb9d80d76c9cba1c4ebe25f737aa8bb`
- 독립 백업 브랜치: `backup/pre-supabase-linear-2026-12-11`
- 백업 브랜치 생성 후 비교: 원본 커밋과 동일(차이 0건)
- CSS 색상 변경 커밋: `2ef9757bd5b2de24d155b1594b288c9d436744b9`
- 상태별 표시 속성 추가 커밋: `204eeb7b68cbf08b0177ff1ca1a02d4b70e597b3`

## 적용 범위

1. `src/style.css`: 원본 스타일 규칙 그대로 보존, 파일 끝에 색상 오버라이드 추가.
   - `.request-page`에 밝은 Supabase 팔레트 적용
   - `.admin-page`에 어두운 Linear 팔레트 적용
   - 글꼴, 글자 크기, 배치, 여백, 구분선, 사용자 폼 입력 필드 구조 변경 없음
   - 기존 비교 전용 디자인의 팔레트를 토대로 구성
2. `src/App.tsx`: 관리자 상태 선택 요소에 `data-status={r.status}` 속성 한 개 추가(상태 색 강조). 기능과 API 동작 변경 없음.
3. 이 파일: 변경 기록과 복구 지침만 추가.

**미변경:** Supabase DB 스키마/데이터, 인증, 환경변수, GitHub Actions 워크플로, 수리 접수 로직, 관리자 로직, 이메일 연동, 비교용 미리보기 파일.

## 롤백(운영 브랜치 현재 상태부터, 디자인 변경만 되돌림)

다른 커밋이 나중에 추가되었다면 그 변경은 보존하면서 본 두 커밋만 역순으로 revert:

```bash
git checkout main
git pull --ff-only origin main
git revert --no-edit 204eeb7b68cbf08b0177ff1ca1a02d4b70e597b3
git revert --no-edit 2ef9757bd5b2de24d155b1594b288c9d436744b9
git push origin main
```

원본 파일 2개만 정확히 복원하는 대안:

```bash
git checkout main
git pull --ff-only origin main
git restore --source origin/backup/pre-supabase-linear-2026-12-11 -- src/style.css src/App.tsx
git add src/style.css src/App.tsx
git commit -m "revert: restore original styles and status markup"
git push origin main
```

**전체 저장소 스냅샷:** https://github.com/MayDayCom/mayday-battery-service/tree/backup/pre-supabase-linear-2026-12-11

주의: 전체 브랜치 리셋/강제 푸시는 이후 작업을 지울 수 있으므로 사용하지 않음.


## 이메일 도메인 선택

- 변경 날짜: 2026-12-16 (KST)
- 백업 브랜치: `backup/pre-email-domain-2026-12-16` (변경 전 main 전체 스냅샷)
- 기능 커밋: `847e02cda8ad59633c4d54a6e7b5798ff01294dd`
- 모바일 레이아웃 커밋: `9d3c4296883a8a9db3a6b7cc02255b040e8f1c30`
- 이메일 형식 검증 수정 커밋: `d11dabedb876dbaa72d706a7c14194cb9375cdd9`
- 빌드 오류 수정 커밋: `3edfcef8f43bf94edcb395762fbe61dafa2dd9f8`
- 이메일 아이디와 도메인을 분리하고 Gmail, Naver, Daum, Kakao, Hanmail, Nate, Outlook, iCloud 선택지를 추가.
- 직접 도메인 입력과 완성된 이메일 주소 붙여넣기를 지원.
- 제출 시 기존과 동일한 단일 `email` 문자열로 조합해 Supabase RPC에 전달. DB 스키마와 관리자 화면은 변경하지 않음.
- main 반영 시 GitHub Pages 자동 배포가 실행될 수 있음.
- 변경 범위와 diff를 확인했으며 자동화 테스트는 실행하지 않음.

복구하려면 main에서 아래 순서로 두 커밋을 되돌림:

```bash
git checkout main
git pull --ff-only origin main
git revert --no-edit 3edfcef8f43bf94edcb395762fbe61dafa2dd9f8
git revert --no-edit d11dabedb876dbaa72d706a7c14194cb9375cdd9
git revert --no-edit 9d3c4296883a8a9db3a6b7cc02255b040e8f1c30
git revert --no-edit 847e02cda8ad59633c4d54a6e7b5798ff01294dd
git push origin main
```

전체 변경 전 스냅샷: https://github.com/MayDayCom/mayday-battery-service/tree/backup/pre-email-domain-2026-12-16


## 이메일 입력칸 단일화

- 변경 날짜: 2026-12-16 (KST)
- 변경 전 백업: `backup/pre-full-email-input-2026-12-16`
- UI 커밋: `9d97ad3f04a4e1229160f6bbfa719cd0d4029b85`
- 레이아웃 커밋: `f774e48b1af0973d6f9e4a39cd03e9df94145e83`
- 이메일 전체 주소를 왼쪽 입력칸 하나에서 입력·확인하게 수정.
- 공통 도메인 선택 시 왼쪽 주소에 도메인을 붙여 표시.
- 직접 입력 선택 시 별도 입력칸 없이 왼쪽 칸에 전체 주소 입력.
- 이메일 붙여넣기와 기존 Supabase 단일 이메일 저장 방식 유지.
- DB 스키마와 관리자 화면 변경 없음.

이 변경만 되돌릴 때:

```bash
git checkout main
git pull --ff-only origin main
git revert --no-edit f774e48b1af0973d6f9e4a39cd03e9df94145e83
git revert --no-edit 9d97ad3f04a4e1229160f6bbfa719cd0d4029b85
git push origin main
```



## 이메일 입력 화면 최종 수정

- 변경 전 백업: `backup/pre-full-email-input-2026-12-16`
- 단일 이메일 입력 UI: `9d97ad3f04a4e1229160f6bbfa719cd0d4029b85`
- 입력 배치: `f774e48b1af0973d6f9e4a39cd03e9df94145e83`
- 안내 문구: `915ffb88c11b49d4dcc2c29e469ac7a529eafd24`
- JSX 수정: `b21a4f2fb8d212a9fe13e8b97ef5e700824910e0`
- GitHub Actions 빌드와 Pages 배포: 성공 확인


## 연락 방법 안내 문구 수정

- 변경 날짜: 2026-12-16 (KST)
- 백업 브랜치: `backup/pre-contact-method-copy-2026-12-16`
- 수정 커밋: `e32ae1171edbbacb272aedcaf801eb29440f9bac`
- 의뢰 안내 문구를 “모든 안내와 답변은 이메일 혹은 문자로 드립니다.”로 변경.
