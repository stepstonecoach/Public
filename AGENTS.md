# 그레이스교회 홈페이지 — AI 작업 규칙 (ChatGPT·Codex 등)

이 저장소의 자세한 작업 규칙과 기능 설명은 **`CLAUDE.md`** 에 있습니다. 작업 전에 반드시 `CLAUDE.md` 전체를 읽고 그대로 따르세요. (Claude 와 ChatGPT 가 같은 규칙을 씁니다. 규칙을 바꾸면 `CLAUDE.md` 를 고치세요.)

## 개발 도구와 기술
- **개발 도구:** 2026년에 Claude(Claude Code)로 처음부터 개발해 왔습니다. 2026-12 부터는 ChatGPT(Codex 등)로도 함께 관리합니다. 같은 날 같은 부분을 두 도구로 동시에 고치지 않도록 서로 알립니다.
- **화면·서버:** Next.js 16 (App Router, `src/proxy.ts` — `middleware.ts` 아님) + TypeScript + Tailwind CSS v4. 서버 액션은 `src/lib/actions/*`.
- **DB·로그인·파일:** Supabase (Postgres + Auth + Storage, 서울 ap-northeast-2). 클라이언트는 `@supabase/ssr`. 권한은 RLS 정책(`supabase/schema.sql`)이 최종 방어선.
- **배포:** GitHub `main` 에 반영 → Vercel 자동 배포 (서버 지역 서울 icn1, `vercel.json`). 주소 https://www.ingrace.kr
- **DB 변경 방식:** 마이그레이션 도구 없이, SQL 을 `supabase/schema.sql` 에 적고 Supabase 대시보드 › SQL Editor 에서 직접 실행해 왔습니다.
- **자동 작업:** 설교 영상은 Supabase pg_cron 이 30분마다 `/api/videos/sync` 호출(유튜브 RSS). 주보·선교 기도편지는 교회 NAS(시놀로지 작업 스케줄러)가 `tools/nas/upload_bulletin.py` 로 올림(설정 파일 `bulletin_upload.conf` 은 NAS 에만, 커밋 금지).
- **백업:** 저장소 파일은 `tools/backup/backup_storage.py`(관리자 계정으로 로그인, 비밀번호 저장 안 함), DB 는 `supabase db dump`/`pg_dump` 로 따로.
- **메일:** 비밀번호 재설정 메일은 Supabase SMTP(Gmail) 로 발송, 템플릿은 Supabase 대시보드에서 관리.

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
