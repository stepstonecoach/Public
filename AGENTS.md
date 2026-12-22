# 그레이스교회 홈페이지 — AI 작업 규칙 (ChatGPT·Codex 등)

이 저장소의 자세한 작업 규칙과 기능 설명은 **`CLAUDE.md`** 에 있습니다. 작업 전에 반드시 `CLAUDE.md` 전체를 읽고 그대로 따르세요. (Claude 와 ChatGPT 가 같은 규칙을 씁니다. 규칙을 바꾸면 `CLAUDE.md` 를 고치세요.)

## 꼭 지킬 것 (요약)
- 이 저장소는 **공개** 저장소입니다. 비밀번호·API 키·service_role 키·와이파이/출입 비밀번호, `.env.local`, `tools/nas/bulletin_upload.conf`, 성경 본문 파일은 절대 커밋하지 않습니다.
- 협력선교지 실제 나라 이름은 코드에 쓰지 않습니다(코드 FR·GE·KH 사용). 선교사 가족 사진은 `public/` 에 넣지 않습니다.
- 서버 컴포넌트·서버 액션에서는 `requireApproved()` / `requireAdmin()` 으로 권한을 확인합니다(`src/proxy.ts` 만 믿지 않음). `middleware.ts` 는 만들지 않습니다.
- UI 문구는 한국어, 모바일 우선. 색은 `src/app/globals.css` 의 brand / accent / leaf 토큰만 씁니다.
- `main` 에 반영되면 Vercel 이 자동 배포합니다. 올리기 전에 `npm run build` 가 통과해야 합니다.

## DB(게시판 등)를 새로 만들 때
1. 테이블을 만들면 **RLS(권한) 정책도 함께** 작성합니다. 누가 읽고 누가 쓰는지 `CLAUDE.md` 권한 모델에 맞춥니다(`is_admin()`, `is_approved()` 함수 사용).
2. 같은 SQL 을 `supabase/schema.sql` 끝에 **여러 번 실행해도 안전하게**(`create table if not exists`, `drop policy if exists` 후 `create policy` 등) 추가합니다.
3. 코드만 올려서는 DB 가 바뀌지 않습니다. 사람이 Supabase 대시보드 › SQL Editor 에서 그 SQL 을 직접 실행해야 합니다. 실행할 SQL 을 마지막에 따로 보여 주세요.
4. 기능이 바뀌면 `CLAUDE.md` 설명도 함께 고칩니다.
