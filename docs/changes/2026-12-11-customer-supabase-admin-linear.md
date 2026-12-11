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
