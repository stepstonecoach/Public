# 교회 홈페이지 — Claude Code 작업 규칙

## 스택
- Next.js 16 (App Router, `src/proxy.ts` 사용 — middleware.ts 만들지 말 것) + TypeScript + Tailwind CSS v4
- Supabase (Auth + Postgres, RLS로 권한 제어) — `@supabase/ssr`
- 배포: GitHub `main` push → Vercel 자동 배포. 서버 함수 지역은 서울(vercel.json regions icn1) — Supabase DB(ap-northeast-2, 서울)와 같은 곳에 둬야 빠름

## 권한 모델
- 비로그인: 홈, 교회소개, 오시는길(지도·주소 복사·전화 버튼: components/VisitActions), 처음 오시는 분(/welcome, 예배 안내와 방문 안내 공유), 설교, 예배 안내(/guide — 예전 '그레이스 가이드', 메뉴는 교회소개 다음, 예배 시간표·예배 준비·헌금·첫 방문 안내. /worship 은 /guide#worship 로 이동), 오늘의 말씀(본문·해설 — 홈 첫 팝업, daily_readings·commentaries 누구나 조회), /word/[날짜] 말씀 전체 보기(홈 '전체 보기': 날짜 이동, PC 왼쪽 본문 / 오른쪽 은혜 나눔+해설, 나눔은 승인 성도만)
- 교회소개(/about, 공개): 비전과 사명(연간 표어 제외)·이름과 로고·교단·교회의 한 주·GRACE+S·교회연혁·섬기는 사람들·주일예배 안내. 같은 화면에서 #gs-photos 사진 연혁(시기별 이동·사진 확대), #gs-history 연혁 요약으로 복귀. 요약·교역자·예배 정보는 data/church.ts, 상세 연혁과 사진 설명은 data/about.ts, 공개 사진·로고는 public/about/.
- 승인된 성도(profiles.status = 'approved'): 매일묵상, 본인 묵상 기록
- 관리자(profiles.role = 'admin'): /admin 전체
- 셀리더(profiles.is_cell_leader, 관리자가 지정): /cell-report '주간 셀, 부서 보고서' 작성(셀·부서 목록은 cells 테이블, 쉼 주간 소식 rest_note, 태신자 이름·관계·주소·연락처는 prospects jsonb) (`requireCellLeader()`). 보고서는 작성자 본인과 관리자만 열람. 소속기관 중 '교역자'는 보고서 대상이 아님(lib/cells.ts NON_REPORT_CELLS)
- 협력선교지(missions, cells.mission_id): 셀마다 선교지 연결, 기도제목은 관리자가 /admin/missions 에서 업데이트 → 셀보고서에 표시. 보고서에는 낸 때의 선교지 이름(cell_reports.mission)을 기록
- 선교 기도편지(mission_letters, 비공개 저장소 mission-letters): 승인 성도만 /news/missions/[code] 에서 열람(서명 주소). 협력선교사 소개(data/missions.ts code)와 missions.code 로 연결(국가 약자 FR·GE·KH) — 실제 선교지 이름은 코드에 적지 않음. 선교사 가정 사진(missions.photo_path, 비공개 저장소 mission-photos): 관리자가 선교기도제목에서 올림, 협력선교사 페이지에서 승인 성도에게만 보임 — 사진 파일은 공개 저장소(public/)에 넣지 않음. 선교지 이야기(실제 나라 이름 포함 가능)는 missions.intro 에 저장해 승인 성도에게만 카드 소개 글로 보임(비우면 data/missions.ts 기본 문구, 관리자 선교기도제목에서 고침). 관리자는 선교기도제목 › '기도편지 업로드'(/admin/missions/[id]/letters). NAS 자동: 같은 스크립트가 LETTERS_BASE/{선교지 이름}/파일 중 안 올린 것만 nas_register_mission_letter() 로 등록(source_key 중복 방지)
- 그레이스 달력(calendar_events: 아무 날짜의 행사·모임 + 시간·장소·매주 반복 추가, sunday_duties): 누구나 조회(첫 화면 달력 + 아래 '앞으로 2주 일정'), 관리자만 수정 (/admin/calendar, '달력 일괄 업데이트': 기간의 매일을 엑셀로 내려받아 행사·모임과 주일 담당자를 한꺼번에 올림)
- 설교 페이지 '다음세대와 함께' 카드(components/NextGenCard, 내용은 DB next_gen_cards, 관리자가 /admin/nextgen 에서 올림(영상 칸을 비우면 그날 주일 설교 영상 자동), 네 순간 안내 문구는 data/nextGen.ts): 주일 설교와 기도회 사이, 가장 최근 카드 하나만 보임(지난 카드 목록 없음)
- 설교·기도회 영상(videos): 유튜브 RSS에서 30분마다 자동 수집 (Supabase pg_cron → /api/videos/sync → ingest_videos, 토큰은 private.settings). 누구나 조회, 관리자만 수정. 종류 kind: sermon(주일 설교)·prayer(기도회 — 주일이 아닌 절기·특별 예배도 여기에. 제목에 성탄·송구영신·고난주간·부활절·추수감사 등이면 동기화가 kind=festival 로 보내고 ingest_videos 가 prayer 로 저장, 같은 날 같은 예배 이름의 생방송·편집본은 편집본만 남김). DB 는 special 도 허용하지만 쓰지 않음. 관리자 /admin/videos 에서 유튜브 주소로 직접 추가(addVideo, source=manual, 빈 칸은 oEmbed 제목에서 채움, 직접 추가한 것만 지우기 가능)
- 공개 묵상은 `shared_meditations()` 함수로만 작성자 이름과 함께 조회 (/meditation/shared, 승인 성도만)
- 비밀번호 찾기: /forgot-password → 재설정 메일(Supabase SMTP: Gmail 앱 비밀번호, 템플릿은 token_hash 링크 → /auth/callback?type=recovery&next=/reset-password) → /reset-password. SMTP: 개인 지메일 앱 비밀번호(보내는 주소는 ingracekr@gmail.com 별칭), passwordResetEnabled=true
- 관리자 비밀번호 초기화(성도 요청 시, 이메일을 모르시는 어르신 등): /admin/members/[id] 아래 '임시 비밀번호로 초기화' → admin_reset_password() 가 auth.users 비밀번호를 바꿈(관리자만, 다른 관리자·본인은 안 됨, admin_password_resets 에 누가 언제 했는지만 기록). 임시 비밀번호는 화면에 한 번만 보이고 저장 안 함. 성도는 로그인 후 내 정보 › 비밀번호 바꾸기(/reset-password)
- 내 정보(/account, 로그인한 등록 성도 — 승인 대기 포함): 교인등록 후에도 본인이 교적카드(인적사항·신앙 이력·직분·양육·사역·가족·사진·연락망 동의)를 고침(updateMyProfile). 교인번호·소속기관·등록일·등록 단계·승인은 교회 관리 항목이라 보여 주기만 함(DB 트리거 protect_profile_columns 도 막음). PC 는 메뉴 오른쪽 주황 '내 정보' 표시, 휴대폰은 메뉴 안, 승인 대기 화면에도 링크
- 소셜 로그인(카카오·네이버·구글): Supabase에서 켠 공급자만 버튼 표시(lib/social.ts). 처음 들어온 소셜 회원은 privacy_agreed_at 이 비어 있어 /signup 에서 교적카드(completeRegistry)부터 작성
- 메인 메뉴(church.ts navItems): 교회소개·예배 안내·설교·매일묵상·교회소식·GRACE+S(/news/grace-s, data/graceS.ts — 하위 메뉴 6개 G·R·A·C·E·+S 는 같은 페이지 사역 소개 #glorify 등으로 이동, 사진은 public/grace-s/)·다음세대(/next-gen, 하위 주일학교 #sunday-school·학생부 #youth, 문구·사진 경로는 data/nextGenDepts.ts, 사진은 공개 사진첩 albums)·협력선교사(/news/missions: 소개 문구는 data/missions.ts, 누구나)·오시는길. 온라인헌금은 예배 안내의 ‘감사로 드리는 헌금’(/guide#offering, 계좌복사, /news/offering 은 그리로 이동). '교회소식'은 누르면 최신 주보(/news/bulletin/latest), 하위 메뉴 공지사항·주보·중보기도제목·사진첩
- 소식(notices, bulletins + 공개 저장소 bulletins): 누구나 조회, 관리자만 작성(/admin/news '교회 소식' 관리: 공지사항·주보·그레이스 사진첩 탭). 주보는 갤러리(thumb_path 미리보기)로 12개씩. 그레이스 사진첩(photo_albums, 저장소 albums 공개 / albums-private 승인 성도만): 소식 탭, 최신순 12개씩, 새가족 사진(members_only)은 승인 성도만. 관리자가 사진첩을 새로 만들 때 사진은 브라우저에서 긴 변 1920px JPEG로 줄여 저장소에 바로 올림(AlbumForm), 공개 범위는 처음에만 정함. NAS 주보 자동 올리기: 시놀로지 작업 스케줄러가 토요일에 tools/nas/upload_bulletin.py 실행 → 'NAS 주보 계정'(profiles.bulletin_uploader, 저장소 bulletins 올리기만 허용)으로 로그인해 올리고 nas_register_bulletin() 으로 등록(그 주일 주보가 이미 있으면 건너뜀). 설정 파일 bulletin_upload.conf 는 커밋 금지. 기존 홈페이지 주보는 /api/admin/bulletins/migrate 로 옮김(관리자 전용) 팝업 공지는 첫 화면 '오늘의 묵상' 팝업이 닫힌 뒤 표시
- 배너 팝업(banners, 누구나 조회·관리자만 수정): 송구영신·성탄 등 절기 안내. 관리자 /admin/news/banners 에서 문구(위쪽 작은 글씨·제목·한두 줄·일시·장소·덧붙임·버튼)와 색 테마(night 밤하늘/xmas 성탄/dawn 새벽, components/BannerCard)·보이는 기간을 넣고 미리보기. 첫 화면 components/BannerPopup 이 '오늘의 말씀' 팝업보다 먼저 뜸(afterBannerPopup 으로 묵상 팝업이 기다림), 오늘 하루 보지 않기/닫기
- 교회 소식 NEW(빨간색, 3일): news_freshness() 가 종류별 마지막 올린 시각만 알려 줌(공지·주보·중보기도제목·사진첩). components/NewBadge — 메뉴 '교회소식'·하위 메뉴·소식 탭·공지 목록 줄에 표시
- 중보기도제목(prayer_topics, 주별 week_start=월요일): 등록교인(승인 성도)만 /news/prayers 열람, 최신 먼저 3주씩(영상 링크 없음). 관리자는 /admin/news/prayers 에서 입력(한 줄에 하나). 내용은 매주 화요일 기도회 영상 끝 '금주의 기도제목'. NAS 자동: 같은 스크립트(upload_bulletin.py)가 PRAYERS_BASE/0. {연도}년/{날짜} 저녁기도회/*.pptx 에서 '금주의 기도제목' 슬라이드를 읽어 nas_register_prayer_topics() 로 등록(최근 2주 화요일, 그 주가 이미 있으면 건너뜀). NAS 작업 스케줄러에 화요일 밤 실행 추가
- 달란트(2026-12): 1년 성경일독(/reading, 일독표는 data/readingPlan.ts 365개, 열쇠 "MM-DD") 본문 체크 1개 = 1달란트(reading_checks, 한 해 최대 365, 체크 풀면 빠짐) + 그날 말씀에 그날 처음 남긴 묵상 노트 = 1달란트(하루 1번, 따로 저장 안 하고 meditations 의 meditation_date 와 created_at(서울) 이 같은 날을 셈 — created_at 은 트리거로 서버 시각 고정). 새해(서울 1월 1일)에 체크·달란트 새로 시작, 지난해 기록은 보관. 적립 팝업은 components/TalentPopup(showTalentPopup), 내 달란트 /talents, 첫 화면 HomeReadingCard, 관리자 /admin/talents(talent_summary() 로 날 수만, 엑셀 내려받기). 모두 승인 성도만
- 묵상 나눔 댓글(meditation_comments): 승인 성도가 공개 묵상에 작성, 본인·묵상 작성자·관리자 삭제. 이름은 shared_meditation_comments() 로만 조회
- 백업: 저장소 파일은 tools/backup/backup_storage.py (관리자 계정으로 로그인, 비밀번호는 실행 때 입력·저장 안 함, 이미 받은 파일은 건너뜀). DB 는 supabase db dump/pg_dump 로 따로
- 예배 안내(/guide): 인사·예배 준비는 data/guide.ts, 시간표·헌금 계좌는 data/church.ts. 주일은 바로 표시, 주중·예배 준비·헌금은 펼침. 기존 #worship·#offering 링크 유지. 처음 오시는 분(/welcome)과 방문 카드·등록 절차·자주 묻는 질문·오시는 길을 components/VisitorGuide.tsx에서 공유. 시설 안내·와이파이는 2026-12 화면에서 삭제(guide_secrets·/admin/guide 는 남아 있으나 링크 없음). 저장소가 공개이므로 비밀 값을 코드·schema.sql 에 적지 않음
- 서버 컴포넌트/액션에서는 반드시 `requireApproved()` / `requireAdmin()` 호출 (proxy만으로 보호하지 않음)
- DB 권한은 `supabase/schema.sql` 의 RLS 정책이 최종 방어선. 테이블을 추가하면 RLS도 함께 작성
- 성도 묵상(meditations): 작성 창에서 '성도들과 나누기'가 기본으로 켜져 있음(끌 수 있음, DB 기본값은 비공개). is_public=true 인 글만 승인된 성도가 열람. 관리자도 남의 비공개 묵상은 볼 수 없게 유지
- 개역개정: 대한성서공회 사용 허락. 관리자가 본문·해설 관리에서 개역개정 파일(.txt)을 올리면 bible_verses(관리자만 조회)에 저장, 본문 범위대로 daily_readings.scripture 를 채움(lib/bibleText.ts). 파일은 공개 저장소에 넣지 않음
- 성서유니온·개역개정 본문은 크롤링하거나 iframe으로 넣지 않음 — 외부 페이지 팝업도 쓰지 않고, 관리자가 등록한 본문(daily_readings)만 묵상 창 위쪽에 표시. 홈 첫 팝업은 '오늘의 말씀 묵상'(TodayMeditationPopup: 본문·해설 누구나, 승인 성도는 묵상 기록 + 그날 공개 묵상 5개씩 숫자 탭)

## 폴더
- `src/data/church.ts` 교회 정보, `src/data/memberFields.ts` 가입 항목 선택지
- `src/lib/actions/*` 서버 액션, `src/lib/members.ts` 관리자 검색 조건(목록·엑셀 공용)
- 색상: `src/app/globals.css` @theme 의 brand(하늘)/accent(주황)/leaf(연두) 토큰만 사용

## 규칙
- UI 문구는 한국어
- 모바일 우선 반응형
- `.env.local` 커밋 금지, 비밀키(service_role)는 코드에 넣지 않음
- DB 구조를 바꾸면 `supabase/schema.sql` 에 반영 (여러 번 실행해도 안전하게)
- push 전에 `npm run build` 로 빌드 확인
