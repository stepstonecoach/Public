# 교회 홈페이지

Next.js + Tailwind CSS + Supabase. GitHub `main`에 push하면 Vercel이 자동 배포합니다.

## 기능
- 교회소개 · 예배안내 · 오시는길 (`src/data/church.ts` 에서 내용 수정)
- 설교: 유튜브 2025년 1월~ 영상, 최신순, 월별
- 매일묵상: [오늘의 말씀 묵상하기]를 누르면
  - 성서유니온 오늘의 본문(sum.su.or.kr:8888/bible/today)이 바로 열림 — PC: 왼쪽 팝업 창, 휴대폰: 새 탭 (본문을 가져오거나 끼워 넣지 않음)
  - 이 사이트에는 위·아래로 나뉜 묵상 창이 열림: 위 = 관리자가 입력한 날짜별 본문(승인 성도만, 글자 크기 조절), 아래 = 묵상 기록 (각각 따로 스크롤)
  - 입력: 날짜, 본문 제목, 묵상, 기도(선택), 공개 여부(기본 나만 보기)
  - 작성 중 내용은 브라우저에 자동 임시 저장 → 로그인 안 한 상태로 저장하면 로그인 후 이어서 저장
  - 내 묵상 노트(/meditation/my): 최신순 카드, 수정·삭제
- 스마트폰으로 홈에 들어오면 '오늘의 묵상' 팝업 (하루 한 번, 오늘 하루 보지 않기)
- 날짜별 본문·담임목사 해설 (승인된 성도만, 관리자가 입력)
- 성도 등록: 가입 신청 → 이메일 인증 → 관리자 승인
- 관리자: 성도 검색(이름·연락처·교구·직분·신급·성별·생일 월·나이·등록일), 승인/반려, 정보 수정, 엑셀 다운로드, 본문·해설 입력, 읽기표 일괄 등록

## Supabase 설정 (처음 한 번)
1. supabase.com → New project (지역: Northeast Asia (Seoul))
2. **SQL Editor** → `supabase/schema.sql` 내용을 붙여넣고 Run
3. **Authentication → URL Configuration**
   - Site URL: 배포 주소 (예: https://새도메인)
   - Redirect URLs: `http://localhost:3000/**`, `https://새도메인/**`, `https://*.vercel.app/**`
4. **Authentication → Email Templates → Confirm signup** 의 링크를 아래로 바꾸면
   휴대폰 등 다른 기기에서 메일을 열어도 인증됩니다.
   ```
   {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/pending
   ```
5. **Project Settings → API Keys** 에서 URL과 Publishable(anon) key를 `.env.local`과 Vercel 환경변수에 등록
6. 담임목사님이 사이트에서 가입·이메일 인증 → SQL Editor에서 `schema.sql` 맨 아래 주석의 update 문으로 관리자 지정

> 기본 메일 발송은 시간당 몇 통으로 제한됩니다. 성도 가입이 몰릴 때는
> Authentication → SMTP Settings 에 교회 메일(예: Gmail, 네이버 SMTP)을 연결하세요.

## 처음 실행
```powershell
npm install
copy .env.example .env.local   # 값 채우기
npm run dev                    # http://localhost:3000
```

## 구조
```
supabase/schema.sql            DB 테이블 + 권한(RLS)
src/proxy.ts                   로그인 세션 갱신, 보호 경로 접근 제어
src/app/
  page.tsx                     홈
  about/ worship/ location/    교회소개 / 예배안내 / 오시는길
  sermons/                     설교 (유튜브)
  login/ signup/ pending/      로그인 / 등록 신청 / 승인 대기
  auth/callback/               이메일 인증 처리
  meditation/                  오늘 묵상으로 이동
    [slug]/                    날짜별 묵상 (예: /meditation/2026-12-07)
    my/                        내 묵상 모아보기
  admin/
    members/                   성도 검색·승인 / [id] 수정 / export 엑셀
    readings/                  본문·해설 관리 (월별) / [date] 입력
src/data/church.ts             교회 정보
src/data/memberFields.ts       직분·신급·교구 목록, 개인정보 동의 문구
src/lib/                       supabase, auth, youtube, members(검색), actions(서버 액션)
public/logo.jpg                로고
```

## 저작권 안내
- 개역개정 본문을 홈페이지에 게재하려면 대한성서공회의 사용 허가가 필요할 수 있습니다 (bskorea.or.kr → 성경의 저작권).
- 성서유니온 매일성경의 해설 내용은 옮겨 싣지 않고, 읽기표(본문 범위)만 참고합니다.
