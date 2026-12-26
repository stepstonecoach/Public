-- =====================================================================
-- 교회 홈페이지 DB 스키마 (Supabase → SQL Editor 에 통째로 붙여넣고 Run)
-- 여러 번 실행해도 안전하도록 작성했습니다.
-- =====================================================================

-- ---------- 1. 성도 정보 ----------------------------------------------
do $$ begin
  create type public.member_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_role as enum ('member', 'admin');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id             uuid primary key references auth.users on delete cascade,
  email          text,
  name           text not null default '',
  phone          text,
  birth_date     date,
  birth_month    int generated always as (extract(month from birth_date)::int) stored,
  gender         text check (gender in ('남', '여')),
  address        text,
  district       text,          -- 교구/구역/목장
  position       text,          -- 직분
  baptism        text,          -- 신급 (세례 등)
  registered_at  date,          -- 교회 등록일
  family_note    text,          -- 가족 관계
  memo           text,          -- 관리자 메모 (관리자만 수정)
  status         public.member_status not null default 'pending',
  role           public.member_role   not null default 'member',
  privacy_agreed_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists profiles_status_idx   on public.profiles (status);
create index if not exists profiles_district_idx on public.profiles (district);
create index if not exists profiles_name_idx     on public.profiles (name);

-- 새가족 등록 단계 (임시 등록 → 새가족 교육 중 → 정식 등록) 와 소속 셀
--   * status(승인 대기/승인/반려)는 "사이트 이용 승인", registration_stage 는 "교회 등록 단계"
--   * 이미 테이블을 만든 뒤에 실행해도 안전하도록 alter 로 추가
do $$ begin
  create type public.registration_stage as enum ('temporary', 'education', 'regular');
exception when duplicate_object then null; end $$;

alter table public.profiles
  add column if not exists registration_stage public.registration_stage not null default 'temporary',
  add column if not exists cell text;

create index if not exists profiles_stage_idx on public.profiles (registration_stage);
create index if not exists profiles_cell_idx  on public.profiles (cell);

-- 온라인 교적카드 항목 (주민등록번호 등 고유식별정보는 수집하지 않음)
alter table public.profiles
  add column if not exists member_no          text,                       -- 교인번호
  add column if not exists photo_path         text,                       -- 교적 사진 (storage: member-photos)
  add column if not exists birth_calendar     text,                       -- 양력/음력
  add column if not exists household_head     text,                       -- 세대주 성명
  add column if not exists household_relation text,                       -- 세대주와의 관계
  add column if not exists occupation         text,                       -- 직업/직장
  add column if not exists car_number         text,                       -- 차량번호
  add column if not exists baptism_date       date,                       -- 세례(입교) 일자
  add column if not exists baptism_church     text,                       -- 세례(입교) 집례 교회
  add column if not exists registration_type  text,                       -- 등록 구분
  add column if not exists previous_church    text,                       -- 이전 출석교회 / 인도자
  add column if not exists training           text[] not null default '{}', -- 양육 이수 과정
  add column if not exists ministries         text[] not null default '{}', -- 봉사부서 (현재/희망)
  add column if not exists prayer_request     text,                       -- 기도제목·심방 요청 (교역자 열람용)
  add column if not exists visit_requested    boolean not null default false, -- 목회자 심방 희망
  add column if not exists family             jsonb not null default '[]'::jsonb, -- 가족 사항
  add column if not exists consent_minor      boolean not null default false, -- 14세 미만 자녀 법정대리인 동의
  add column if not exists consent_directory  boolean not null default false; -- 요람·연락망 공유 동의

-- 셀리더 여부 (관리자가 지정) — 셀리더만 주간 셀보고서를 작성
alter table public.profiles
  add column if not exists is_cell_leader boolean not null default false;

do $$ begin
  alter table public.profiles add constraint profiles_birth_calendar_chk check (birth_calendar in ('양력', '음력'));
exception when duplicate_object then null; end $$;

create index if not exists profiles_member_no_idx  on public.profiles (member_no);
create index if not exists profiles_visit_idx      on public.profiles (visit_requested) where visit_requested;
create index if not exists profiles_ministries_idx on public.profiles using gin (ministries);
create index if not exists profiles_training_idx   on public.profiles using gin (training);

-- 권한 확인 함수 (RLS 안에서 재귀 없이 쓰기 위해 security definer)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved'
  );
$$;

-- 가입하면 auth.users 의 메타데이터로 profiles 행을 자동 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  arr_training text[] := coalesce(array(select jsonb_array_elements_text(coalesce(m->'training', '[]'::jsonb))), '{}');
  arr_ministries text[] := coalesce(array(select jsonb_array_elements_text(coalesce(m->'ministries', '[]'::jsonb))), '{}');
begin
  insert into public.profiles (
    id, email, name, phone, birth_date, birth_calendar, gender, address,
    member_no, household_head, household_relation, occupation, car_number,
    baptism, baptism_date, baptism_church, registration_type, registered_at, previous_church,
    position, cell, training, ministries, prayer_request, visit_requested,
    family, family_note, privacy_agreed_at, consent_minor, consent_directory
  ) values (
    new.id,
    new.email,
    coalesce(m->>'name', ''),
    nullif(m->>'phone', ''),
    nullif(m->>'birth_date', '')::date,
    nullif(m->>'birth_calendar', ''),
    nullif(m->>'gender', ''),
    nullif(m->>'address', ''),
    nullif(m->>'member_no', ''),
    nullif(m->>'household_head', ''),
    nullif(m->>'household_relation', ''),
    nullif(m->>'occupation', ''),
    nullif(m->>'car_number', ''),
    nullif(m->>'baptism', ''),
    nullif(m->>'baptism_date', '')::date,
    nullif(m->>'baptism_church', ''),
    nullif(m->>'registration_type', ''),
    nullif(m->>'registered_at', '')::date,
    nullif(m->>'previous_church', ''),
    nullif(m->>'position', ''),
    nullif(m->>'cell', ''),
    arr_training,
    arr_ministries,
    nullif(m->>'prayer_request', ''),
    coalesce((m->>'visit_requested')::boolean, false),
    case when jsonb_typeof(m->'family') = 'array' then m->'family' else '[]'::jsonb end,
    nullif(m->>'family_note', ''),
    nullif(m->>'privacy_agreed_at', '')::timestamptz,
    coalesce((m->>'consent_minor')::boolean, false),
    coalesce((m->>'consent_directory')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 일반 성도가 자기 status/role/memo 를 바꾸지 못하게 막기
--   * 로그인한 사용자(auth.uid() 있음)가 관리자가 아닐 때만 막음
--   * SQL Editor 등 서버 쪽 작업(auth.uid() 없음)은 통과 — 첫 관리자 지정이 가능하도록
--     (비로그인 사용자는 RLS 때문에 profiles 를 수정할 수 없음)
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := old.status;
    new.role   := old.role;
    new.memo   := old.memo;
    new.email  := old.email;
    new.registration_stage := old.registration_stage;
    -- 소속 셀은 교적카드를 처음 작성할 때(소셜 가입 후) 한 번만 본인이 고를 수 있음
    if old.privacy_agreed_at is not null then
      new.cell := old.cell;
      new.privacy_agreed_at := old.privacy_agreed_at;
    end if;
    new.is_cell_leader := old.is_cell_leader;
    new.bulletin_uploader := old.bulletin_uploader; -- 컬럼은 4-10에서 추가
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

alter table public.profiles enable row level security;

drop policy if exists "profiles: 본인 또는 관리자 조회" on public.profiles;
create policy "profiles: 본인 또는 관리자 조회" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: 본인 또는 관리자 수정" on public.profiles;
create policy "profiles: 본인 또는 관리자 수정" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: 관리자 삭제" on public.profiles;
create policy "profiles: 관리자 삭제" on public.profiles
  for delete using (public.is_admin());


-- ---------- 2. 날짜별 본문 (매일성경 읽기표 기준) ----------------------
create table if not exists public.daily_readings (
  reading_date date primary key,
  reference    text not null default '',  -- 예: 시편 23:1-6
  title        text,                      -- 본문 제목 (선택)
  scripture    text,                      -- 본문 내용 (개역개정)
  updated_at   timestamptz not null default now()
);

alter table public.daily_readings enable row level security;

-- 오늘의 말씀(본문·해설)은 첫 화면 팝업에서 로그인과 상관없이 누구나 봄
drop policy if exists "readings: 승인 성도 조회" on public.daily_readings;
drop policy if exists "readings: 누구나 조회" on public.daily_readings;
create policy "readings: 누구나 조회" on public.daily_readings
  for select using (true);

drop policy if exists "readings: 관리자 관리" on public.daily_readings;
create policy "readings: 관리자 관리" on public.daily_readings
  for all using (public.is_admin()) with check (public.is_admin());


-- 날짜의 "본문 범위"(예: 시편 23:1-6)만 누구나 볼 수 있게 하는 함수
-- (본문 내용은 승인된 성도만 — 휴대폰 홈 팝업에서 오늘 본문 범위를 보여 주는 데 사용)
create or replace function public.reading_reference(d date)
returns text language sql stable security definer set search_path = public as $$
  select reference from public.daily_readings where reading_date = d;
$$;
-- 지금은 화면에서 쓰지 않음 (본문·해설이 누구나 조회로 바뀜) — 외부 호출 막음 (아래 보안 정리 참고)


-- ---------- 3. 담임목사 해설 ------------------------------------------
create table if not exists public.commentaries (
  reading_date date primary key,
  body         text not null default '',
  author_id    uuid references public.profiles on delete set null,
  updated_at   timestamptz not null default now()
);

alter table public.commentaries enable row level security;

drop policy if exists "commentaries: 승인 성도 조회" on public.commentaries;
drop policy if exists "commentaries: 누구나 조회" on public.commentaries;
create policy "commentaries: 누구나 조회" on public.commentaries
  for select using (true);

drop policy if exists "commentaries: 관리자 관리" on public.commentaries;
create policy "commentaries: 관리자 관리" on public.commentaries
  for all using (public.is_admin()) with check (public.is_admin());


-- ---------- 4. 성도 묵상 노트 ------------------------------------------
--   * 기본은 비공개(나만 보기). 공개(성도들과 은혜 나누기)로 쓴 글만 승인된 성도가 볼 수 있음
--   * 작성·수정·삭제는 본인만. 관리자도 남의 비공개 묵상은 볼 수 없음
create table if not exists public.meditations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles on delete cascade,
  meditation_date date not null,
  passage_title   text not null default '',   -- 예: 창세기 1:1-10
  content         text not null,              -- 나의 묵상
  prayer          text,                       -- 오늘의 기도 (선택)
  is_public       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint meditations_content_len check (char_length(content) between 1 and 20000),
  constraint meditations_passage_len check (char_length(passage_title) <= 200),
  constraint meditations_prayer_len  check (prayer is null or char_length(prayer) <= 5000)
);

create index if not exists meditations_user_idx
  on public.meditations (user_id, meditation_date desc, created_at desc);
create index if not exists meditations_public_idx
  on public.meditations (meditation_date desc) where is_public;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists meditations_touch on public.meditations;
create trigger meditations_touch
  before update on public.meditations
  for each row execute function public.touch_updated_at();

alter table public.meditations enable row level security;

drop policy if exists "meditations: 본인 또는 공개글 조회" on public.meditations;
create policy "meditations: 본인 또는 공개글 조회" on public.meditations
  for select using (user_id = auth.uid() or (is_public and public.is_approved()));

drop policy if exists "meditations: 승인 성도 본인 작성" on public.meditations;
create policy "meditations: 승인 성도 본인 작성" on public.meditations
  for insert with check (user_id = auth.uid() and public.is_approved());

drop policy if exists "meditations: 본인 수정" on public.meditations;
create policy "meditations: 본인 수정" on public.meditations
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_approved());

drop policy if exists "meditations: 본인 삭제" on public.meditations;
create policy "meditations: 본인 삭제" on public.meditations
  for delete using (user_id = auth.uid());

-- 이전 버전의 journals 테이블이 있으면 내용을 meditations 로 옮김 (여러 번 실행해도 중복되지 않음)
do $$ begin
  if to_regclass('public.journals') is not null then
    insert into public.meditations (user_id, meditation_date, passage_title, content, created_at, updated_at)
    select j.user_id, j.reading_date, coalesce(r.reference, ''), j.body, j.created_at, j.updated_at
    from public.journals j
    left join public.daily_readings r on r.reading_date = j.reading_date
    where btrim(j.body) <> ''
      and not exists (
        select 1 from public.meditations m
        where m.user_id = j.user_id and m.meditation_date = j.reading_date and m.content = j.body
      );
  end if;
end $$;


-- ---------- 4-1. 소속기관 (셀처치·부서) 목록 ---------------------------
--   * 관리자가 추가·이름 변경·순서·숨김을 관리
--   * 표시 중인 목록은 누구나 조회 (성도 등록 양식의 선택지)
create table if not exists public.cells (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(btrim(name)) between 1 and 40),
  sort_order int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.cells enable row level security;

drop policy if exists "cells: 표시 중인 목록 조회" on public.cells;
create policy "cells: 표시 중인 목록 조회" on public.cells
  for select to anon, authenticated using (is_active or public.is_admin());

drop policy if exists "cells: 관리자 관리" on public.cells;
create policy "cells: 관리자 관리" on public.cells
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 셀·부서 목록은 관리자 '소속기관 관리'에서 관리 (2026-12: 실로암 → 실로암(남)·실로암(여), 주일학교 추가)
insert into public.cells (name, sort_order) values ('실로암(남)', 5), ('실로암(여)', 6), ('주일학교', 8) on conflict (name) do nothing;

-- 협력선교지: 셀마다 하나씩 연결, 기도제목은 관리자가 수시로 고침 (셀보고서에 보임)
create table if not exists public.missions (
  id                uuid primary key default gen_random_uuid(),
  name              text not null unique check (char_length(btrim(name)) between 1 and 40),
  sort_order        int not null default 0,
  prayer            text not null default '' check (char_length(prayer) <= 5000),
  prayer_updated_at timestamptz,
  created_at        timestamptz not null default now()
);
alter table public.missions enable row level security;
drop policy if exists "missions: 승인 성도 조회" on public.missions;
create policy "missions: 승인 성도 조회" on public.missions
  for select to authenticated using (public.is_approved());
drop policy if exists "missions: 관리자 관리" on public.missions;
create policy "missions: 관리자 관리" on public.missions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
insert into public.missions (name, sort_order) values ('프랑스', 1), ('조지아', 2), ('캄보디아', 3)
  on conflict (name) do nothing;

alter table public.cells
  add column if not exists mission_id uuid references public.missions on delete set null;


-- ---------- 4-2. 공개 묵상 나눔 (승인 성도만) ----------------------------
-- 공개로 선택한 묵상을 작성자 이름과 함께 5개씩 보여 줌.
-- profiles 는 본인·관리자만 읽을 수 있으므로, 이름은 이 함수로만 꺼냄 (승인 성도만 호출 가능)

-- 묵상 나눔 댓글: 승인 성도가 공개 묵상에 남김. 본인·묵상 작성자·관리자가 지울 수 있음
create table if not exists public.meditation_comments (
  id            uuid primary key default gen_random_uuid(),
  meditation_id uuid not null references public.meditations on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles on delete cascade,
  body          text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at    timestamptz not null default now()
);
create index if not exists meditation_comments_idx on public.meditation_comments (meditation_id, created_at);

alter table public.meditation_comments enable row level security;
drop policy if exists "meditation_comments: 공개 묵상 댓글 조회" on public.meditation_comments;
create policy "meditation_comments: 공개 묵상 댓글 조회" on public.meditation_comments
  for select to authenticated using (
    user_id = auth.uid() or public.is_admin()
    or (public.is_approved() and exists (select 1 from public.meditations m where m.id = meditation_id and m.is_public))
  );
drop policy if exists "meditation_comments: 승인 성도 작성" on public.meditation_comments;
create policy "meditation_comments: 승인 성도 작성" on public.meditation_comments
  for insert to authenticated with check (
    user_id = auth.uid() and public.is_approved()
    and exists (select 1 from public.meditations m where m.id = meditation_id and m.is_public)
  );
drop policy if exists "meditation_comments: 본인·묵상 작성자·관리자 삭제" on public.meditation_comments;
create policy "meditation_comments: 본인·묵상 작성자·관리자 삭제" on public.meditation_comments
  for delete to authenticated using (
    user_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.meditations m where m.id = meditation_id and m.user_id = auth.uid())
  );

-- 댓글 목록 (작성자 이름 포함) — 승인 성도만, 공개 묵상의 댓글만
drop function if exists public.shared_meditation_comments(uuid[]);
create or replace function public.shared_meditation_comments(p_ids uuid[])
returns table (id uuid, meditation_id uuid, body text, author_name text, created_at timestamptz, can_delete boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.meditation_id, c.body, p.name, c.created_at,
         (c.user_id = auth.uid() or m.user_id = auth.uid() or public.is_admin())
  from public.meditation_comments c
  join public.meditations m on m.id = c.meditation_id
  join public.profiles p on p.id = c.user_id
  where public.is_approved() and m.is_public and c.meditation_id = any(p_ids)
  order by c.created_at;
$$;
revoke all on function public.shared_meditation_comments(uuid[]) from public, anon;
grant execute on function public.shared_meditation_comments(uuid[]) to authenticated;

drop function if exists public.shared_meditations(date, int, int);
create or replace function public.shared_meditations(p_date date default null, p_limit int default 5, p_offset int default 0)
returns table (
  id uuid, meditation_date date, passage_title text, content text, prayer text,
  author_name text, created_at timestamptz, total bigint, comment_count bigint, mine boolean
)
language sql stable security definer set search_path = public as $$
  select m.id, m.meditation_date, m.passage_title, m.content, m.prayer,
         p.name, m.created_at, count(*) over (),
         (select count(*) from public.meditation_comments c where c.meditation_id = m.id),
         m.user_id = auth.uid()
  from public.meditations m
  join public.profiles p on p.id = m.user_id
  where m.is_public
    and public.is_approved()
    and (p_date is null or m.meditation_date = p_date)
  order by m.meditation_date desc, m.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0);
$$;
revoke all on function public.shared_meditations(date, int, int) from public, anon;
grant execute on function public.shared_meditations(date, int, int) to authenticated;


-- ---------- 4-3. 주간 셀보고서 (셀리더 작성, 관리자 열람) -----------------
create or replace function public.is_cell_leader()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved' and is_cell_leader
  );
$$;

create table if not exists public.cell_reports (
  id             uuid primary key default gen_random_uuid(),
  author_id      uuid not null default auth.uid() references public.profiles on delete cascade,
  cell           text not null check (char_length(cell) between 1 and 40),
  reporter_name  text not null default '' check (char_length(reporter_name) <= 40),
  meeting_type   text not null default 'offline' check (meeting_type in ('offline', 'online', 'skip')),
  meeting_date   date not null,
  start_time     time,
  end_time       time,
  attendees      jsonb not null default '[]'::jsonb,  -- [{name, attended}]
  extra_count    int not null default 0 check (extra_count between 0 and 999),    -- 명단 외 참석
  youth_count    int not null default 0 check (youth_count between 0 and 999),    -- 그중 어린이·청소년
  newcomer_count int not null default 0 check (newcomer_count between 0 and 999), -- 그중 첫 참석
  total_count    int not null default 0 check (total_count between 0 and 999),
  word_life      text check (word_life is null or char_length(word_life) <= 5000),       -- 함께 나눈 말씀과 삶
  cell_prayer    text check (cell_prayer is null or char_length(cell_prayer) <= 3000),
  church_prayer  text check (church_prayer is null or char_length(church_prayer) <= 3000),
  mission_prayer text check (mission_prayer is null or char_length(mission_prayer) <= 3000),
  prospects      jsonb not null default '[]'::jsonb,  -- 태신자 [{member, name, note}]
  care_request   text not null default 'none' check (care_request in ('none', 'call', 'visit')),
  care_note      text check (care_note is null or char_length(care_note) <= 3000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 이번 주 쉼일 때 '쉼 주간 소식'
alter table public.cell_reports
  add column if not exists rest_note text check (rest_note is null or char_length(rest_note) <= 1000);

-- 보고서를 낸 때의 협력선교지 이름 (나중에 셀 연결이 바뀌어도 그대로)
alter table public.cell_reports
  add column if not exists mission text check (mission is null or char_length(mission) <= 40);

create index if not exists cell_reports_date_idx on public.cell_reports (meeting_date desc, cell);
create index if not exists cell_reports_cell_idx on public.cell_reports (cell, meeting_date desc);
create index if not exists cell_reports_author_idx on public.cell_reports (author_id, meeting_date desc);

drop trigger if exists cell_reports_touch on public.cell_reports;
create trigger cell_reports_touch
  before update on public.cell_reports
  for each row execute function public.touch_updated_at();

alter table public.cell_reports enable row level security;

drop policy if exists "cell_reports: 작성자 또는 관리자 조회" on public.cell_reports;
create policy "cell_reports: 작성자 또는 관리자 조회" on public.cell_reports
  for select to authenticated using (author_id = auth.uid() or public.is_admin());

drop policy if exists "cell_reports: 셀리더 작성" on public.cell_reports;
create policy "cell_reports: 셀리더 작성" on public.cell_reports
  for insert to authenticated
  with check (author_id = auth.uid() and (public.is_cell_leader() or public.is_admin()));

drop policy if exists "cell_reports: 작성자 또는 관리자 수정" on public.cell_reports;
create policy "cell_reports: 작성자 또는 관리자 수정" on public.cell_reports
  for update to authenticated
  using ((author_id = auth.uid() and (public.is_cell_leader() or public.is_admin())) or public.is_admin())
  with check ((author_id = auth.uid() and (public.is_cell_leader() or public.is_admin())) or public.is_admin());

drop policy if exists "cell_reports: 작성자 또는 관리자 삭제" on public.cell_reports;
create policy "cell_reports: 작성자 또는 관리자 삭제" on public.cell_reports
  for delete to authenticated using (author_id = auth.uid() or public.is_admin());


-- ---------- 4-4. 그레이스 달력 (첫 화면 공개, 관리자만 수정) --------------
-- 주요 일정: 하루에 여러 개
create table if not exists public.calendar_events (
  id         uuid primary key default gen_random_uuid(),
  event_date date not null,
  title      text not null check (char_length(btrim(title)) between 1 and 60),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists calendar_events_date_idx on public.calendar_events (event_date, sort_order, created_at);
-- 행사·모임 시간과 장소 (선택)
alter table public.calendar_events add column if not exists start_time time;
alter table public.calendar_events add column if not exists place text;
alter table public.calendar_events drop constraint if exists calendar_events_place_len;
alter table public.calendar_events add constraint calendar_events_place_len check (place is null or char_length(place) <= 40);

alter table public.calendar_events enable row level security;
drop policy if exists "calendar_events: 누구나 조회" on public.calendar_events;
create policy "calendar_events: 누구나 조회" on public.calendar_events
  for select to anon, authenticated using (true);
drop policy if exists "calendar_events: 관리자 관리" on public.calendar_events;
create policy "calendar_events: 관리자 관리" on public.calendar_events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 주일 섬김: 대표기도자 · 봉사 담당자 (주일만)
create table if not exists public.sunday_duties (
  duty_date     date primary key check (extract(dow from duty_date) = 0),
  prayer_leader text check (prayer_leader is null or char_length(prayer_leader) <= 40),
  servers       text check (servers is null or char_length(servers) <= 300),
  updated_at    timestamptz not null default now()
);

drop trigger if exists sunday_duties_touch on public.sunday_duties;
create trigger sunday_duties_touch
  before update on public.sunday_duties
  for each row execute function public.touch_updated_at();

alter table public.sunday_duties enable row level security;
drop policy if exists "sunday_duties: 누구나 조회" on public.sunday_duties;
create policy "sunday_duties: 누구나 조회" on public.sunday_duties
  for select to anon, authenticated using (true);
drop policy if exists "sunday_duties: 관리자 관리" on public.sunday_duties;
create policy "sunday_duties: 관리자 관리" on public.sunday_duties
  for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- ---------- 4-5. 설교·기도회 영상 (유튜브) --------------------------------
-- 주일 설교 = 채널 '동영상' 탭의 '…주일예배' 영상, 기도회 = '라이브'(와 동영상) 탭의 '…기도회' 영상
-- 30분마다 자동으로 새 영상을 가져옴 (아래 pg_cron → /api/videos/sync → ingest_videos)
create table if not exists public.videos (
  video_id   text primary key check (video_id ~ '^[A-Za-z0-9_-]{6,20}$'),
  kind       text not null check (kind in ('sermon', 'prayer', 'special')),  -- special: 절기·특별 영상(성탄절·송구영신·고난주간 등)
  video_date date not null,
  title      text not null check (char_length(title) <= 200),
  scripture  text not null default '' check (char_length(scripture) <= 200),
  preacher   text not null default '' check (char_length(preacher) <= 60),
  service    text not null default '' check (char_length(service) <= 60),  -- 예: 주일예배, 저녁기도회
  hidden     boolean not null default false,  -- 관리자가 목록에서 숨김
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists videos_kind_date_idx on public.videos (kind, video_date desc, created_at desc);
alter table public.videos drop constraint if exists videos_kind_check;
alter table public.videos add constraint videos_kind_check check (kind in ('sermon', 'prayer', 'special'));
-- 출처: upload(동영상 탭 편집본) / live(라이브 녹화) / manual(관리자 추가)
alter table public.videos add column if not exists source text not null default 'upload'
  check (source in ('upload', 'live', 'manual'));

drop trigger if exists videos_touch on public.videos;
create trigger videos_touch
  before update on public.videos
  for each row execute function public.touch_updated_at();

alter table public.videos enable row level security;
drop policy if exists "videos: 누구나 조회" on public.videos;
create policy "videos: 누구나 조회" on public.videos
  for select to anon, authenticated using (not hidden or public.is_admin());
drop policy if exists "videos: 관리자 관리" on public.videos;
create policy "videos: 관리자 관리" on public.videos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 외부(API)에서 보이지 않는 설정 저장소: 동기화 토큰, 사이트 주소
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.settings (
  name  text primary key,
  value text not null
);
alter table private.settings enable row level security;  -- 정책 없음 = API로는 접근 불가
insert into private.settings (name, value)
  values ('video_sync_token', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (name) do nothing;
-- 사이트 주소가 바뀌면 이 값만 고치면 됨: update private.settings set value = 'https://새주소' where name = 'site_url';
insert into private.settings (name, value) values ('site_url', 'https://homepagesumai.vercel.app')
  on conflict (name) do nothing;

-- 새 영상 넣기: 동기화 토큰이 맞거나 관리자일 때만. 이미 있는 영상은 건드리지 않음 (관리자 수정 보존)
-- 주일 설교: 생방송(live)이 먼저 들어오고, 같은 날 편집본(upload)이 올라오면 편집본으로 바꿈
create or replace function public.ingest_videos(p_token text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  r record;
  n int := 0;
  k int;
begin
  if not (public.is_admin()
          or (p_token is not null and p_token = (select value from private.settings where name = 'video_sync_token'))) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  for r in
    select * from jsonb_to_recordset(p_rows) as x(video_id text, kind text, video_date date, title text,
                                                  scripture text, preacher text, service text, source text)
    where x.video_id ~ '^[A-Za-z0-9_-]{6,20}$' and x.kind in ('sermon', 'prayer', 'festival')
      and x.video_date >= date '2025-01-01'
    order by (x.source = 'live')  -- 편집본 먼저 처리
  loop
    if r.kind = 'sermon' then
      if coalesce(r.source, 'upload') = 'live' then
        -- 그날 설교(절기 영상)가 이미 있으면 생방송은 넣지 않음
        continue when exists (select 1 from public.videos v where v.kind = r.kind and v.video_date = r.video_date);
      else
        -- 편집본이 올라오면 같은 날 생방송은 지움 (관리자가 직접 넣은 영상은 그대로)
        delete from public.videos v
         where v.kind = r.kind and v.video_date = r.video_date and v.source = 'live' and v.video_id <> r.video_id;
      end if;
    elsif r.kind = 'festival' then
      -- 주일이 아닌 절기·특별 예배 → 기도회 목록. 같은 날 같은 예배 이름이면 편집본(또는 관리자 추가)만 남김
      if coalesce(r.service, '') = '' then
        null;
      elsif coalesce(r.source, 'upload') = 'live' then
        continue when exists (select 1 from public.videos v where v.video_date = r.video_date and v.service = r.service and v.video_id <> r.video_id);
      else
        -- 같은 예배의 편집본·관리자 추가 영상이 이미 있으면 넣지 않음 (먼저 들어온 것 유지)
        continue when exists (select 1 from public.videos v where v.video_date = r.video_date and v.service = r.service
                                and v.source <> 'live' and v.video_id <> r.video_id);
        delete from public.videos v
         where v.video_date = r.video_date and v.service = r.service and v.source = 'live' and v.video_id <> r.video_id;
      end if;
      r.kind := 'prayer';
    end if;

    insert into public.videos (video_id, kind, video_date, title, scripture, preacher, service, source)
    values (r.video_id, r.kind, r.video_date, left(r.title, 200), left(coalesce(r.scripture, ''), 200),
            left(coalesce(r.preacher, ''), 60), left(coalesce(r.service, ''), 60),
            case when r.source in ('upload', 'live') then r.source else 'upload' end)
    on conflict (video_id) do nothing;
    get diagnostics k = row_count;
    n := n + k;
  end loop;
  return n;
end;
$$;
revoke all on function public.ingest_videos(text, jsonb) from public;
grant execute on function public.ingest_videos(text, jsonb) to anon, authenticated;

-- 30분마다 사이트의 동기화 주소를 호출 (Supabase pg_cron + pg_net)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule(
  'youtube-video-sync',
  '*/30 * * * *',
  $cron$
    select net.http_get(
      url := (select value from private.settings where name = 'site_url') || '/api/videos/sync',
      headers := jsonb_build_object('Authorization',
        'Bearer ' || (select value from private.settings where name = 'video_sync_token'))
    );
  $cron$
);


-- ---------- 4-6. 소식: 공지사항 · 주보 (누구나 조회, 관리자만 작성) ---------
create table if not exists public.notices (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 100),
  body         text not null default '' check (char_length(body) <= 10000),
  pinned       boolean not null default false,   -- 목록 맨 위 고정
  popup        boolean not null default false,   -- 첫 화면 팝업
  popup_until  date,                             -- 이 날짜까지 팝업 (비우면 계속)
  author_id    uuid default auth.uid() references public.profiles on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists notices_list_idx on public.notices (pinned desc, created_at desc);

-- 팝업 일정: 기간(시작~종료) + 반복(매일 / 주간: 요일 / 월간: 날짜 / 직접 선택: 날짜 목록)
alter table public.notices
  add column if not exists popup_start     date,
  add column if not exists popup_repeat    text not null default 'daily',
  add column if not exists popup_weekdays  smallint[] not null default '{}',  -- 0=일 … 6=토
  add column if not exists popup_monthdays smallint[] not null default '{}',  -- 1~31
  add column if not exists popup_dates     date[] not null default '{}';
alter table public.notices drop constraint if exists notices_popup_repeat_check;
alter table public.notices add constraint notices_popup_repeat_check
  check (popup_repeat in ('daily', 'weekly', 'monthly', 'custom'));

drop trigger if exists notices_touch on public.notices;
create trigger notices_touch before update on public.notices
  for each row execute function public.touch_updated_at();

alter table public.notices enable row level security;
drop policy if exists "notices: 누구나 조회" on public.notices;
create policy "notices: 누구나 조회" on public.notices for select to anon, authenticated using (true);
drop policy if exists "notices: 관리자 관리" on public.notices;
create policy "notices: 관리자 관리" on public.notices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.bulletins (
  id             uuid primary key default gen_random_uuid(),
  bulletin_date  date not null unique,               -- 주일 날짜
  title          text not null default '' check (char_length(title) <= 100),
  body           text check (body is null or char_length(body) <= 20000),
  files          jsonb not null default '[]'::jsonb, -- [{path, name, type}] (bulletins 저장소)
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- 목록(갤러리)용 작은 미리보기 이미지 (bulletins 저장소 경로, 없으면 첫 이미지를 씀)
alter table public.bulletins add column if not exists thumb_path text;

drop trigger if exists bulletins_touch on public.bulletins;
create trigger bulletins_touch before update on public.bulletins
  for each row execute function public.touch_updated_at();

alter table public.bulletins enable row level security;
drop policy if exists "bulletins: 누구나 조회" on public.bulletins;
create policy "bulletins: 누구나 조회" on public.bulletins for select to anon, authenticated using (true);
drop policy if exists "bulletins: 관리자 관리" on public.bulletins;
create policy "bulletins: 관리자 관리" on public.bulletins
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 주보 파일 저장소 (공개 읽기, 관리자만 올리기·지우기) — 이미지·PDF 10MB까지
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bulletins', 'bulletins', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "bulletins: 관리자 업로드" on storage.objects;
create policy "bulletins: 관리자 업로드" on storage.objects
  for insert to authenticated with check (bucket_id = 'bulletins' and public.is_admin());
drop policy if exists "bulletins: 관리자 수정" on storage.objects;
create policy "bulletins: 관리자 수정" on storage.objects
  for update to authenticated using (bucket_id = 'bulletins' and public.is_admin());
drop policy if exists "bulletins: 관리자 삭제" on storage.objects;
create policy "bulletins: 관리자 삭제" on storage.objects
  for delete to authenticated using (bucket_id = 'bulletins' and public.is_admin());


-- ---------- 4-8. 그레이스 사진첩 (소식 > 그레이스 사진첩) -------------
-- 사진 갤러리 + 새가족 갤러리를 하나로, 최신순. 새가족 사진은 승인 성도만 (기존 홈페이지도 로그인 회원만)
create table if not exists public.photo_albums (
  id            uuid primary key default gen_random_uuid(),
  album_date    date not null,
  title         text not null check (char_length(title) between 1 and 200),
  members_only  boolean not null default false,          -- true: 사진은 albums-private 저장소
  photos        jsonb not null default '[]'::jsonb,      -- [{path}]
  thumb_path    text,
  source        text,                                    -- 기존 홈페이지 게시판 (www29 사진 / www28 새가족)
  old_num       integer,
  created_at    timestamptz not null default now()
);
create unique index if not exists photo_albums_old_idx on public.photo_albums (source, old_num) where old_num is not null;
create index if not exists photo_albums_date_idx on public.photo_albums (album_date desc, old_num desc);

alter table public.photo_albums enable row level security;
drop policy if exists "albums: 조회" on public.photo_albums;
create policy "albums: 조회" on public.photo_albums
  for select using (not members_only or public.is_approved());
drop policy if exists "albums: 관리자 관리" on public.photo_albums;
create policy "albums: 관리자 관리" on public.photo_albums
  for all using (public.is_admin()) with check (public.is_admin());

-- 저장소: albums(공개) / albums-private(승인 성도만, 서명된 주소로 보여 줌)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('albums', 'albums', true, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('albums-private', 'albums-private', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "albums: 관리자 업로드" on storage.objects;
create policy "albums: 관리자 업로드" on storage.objects
  for insert to authenticated with check (bucket_id in ('albums', 'albums-private') and public.is_admin());
drop policy if exists "albums: 관리자 삭제" on storage.objects;
create policy "albums: 관리자 삭제" on storage.objects
  for delete to authenticated using (bucket_id in ('albums', 'albums-private') and public.is_admin());
-- 저장소에서 파일을 지우려면(remove) 조회 권한도 있어야 함 → 관리자 조회 허용
drop policy if exists "news-files: 관리자 조회" on storage.objects;
create policy "news-files: 관리자 조회" on storage.objects
  for select to authenticated using (bucket_id in ('bulletins', 'albums', 'albums-private') and public.is_admin());
drop policy if exists "albums-private: 승인 성도 조회" on storage.objects;
create policy "albums-private: 승인 성도 조회" on storage.objects
  for select to authenticated using (bucket_id = 'albums-private' and public.is_approved());


-- ---------- 4-10. NAS 주보 자동 올리기 ---------------------------------------
-- 시놀로지 NAS 작업 스케줄러가 토요일에 'NAS 주보 계정'으로 로그인해 주보 이미지를 올림.
-- 이 계정은 profiles.bulletin_uploader = true (관리자만 지정), 승인 성도가 아니므로 다른 기능은 못 씀.
alter table public.profiles add column if not exists bulletin_uploader boolean not null default false;

create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.status := old.status;
    new.role   := old.role;
    new.memo   := old.memo;
    new.email  := old.email;
    new.registration_stage := old.registration_stage;
    -- 소속 셀은 교적카드를 처음 작성할 때(소셜 가입 후) 한 번만 본인이 고를 수 있음
    if old.privacy_agreed_at is not null then
      new.cell := old.cell;
      new.privacy_agreed_at := old.privacy_agreed_at;
    end if;
    new.is_cell_leader := old.is_cell_leader;
    new.bulletin_uploader := old.bulletin_uploader;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.protect_profile_columns() from public, anon, authenticated;

create or replace function public.is_bulletin_uploader()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and bulletin_uploader);
$$;

drop policy if exists "bulletins: NAS 업로드" on storage.objects;
create policy "bulletins: NAS 업로드" on storage.objects
  for insert to authenticated with check (bucket_id = 'bulletins' and public.is_bulletin_uploader());

-- 주보 등록: 그 주일 주보가 이미 있으면(관리자가 먼저 올렸으면) 건드리지 않음
create or replace function public.nas_register_bulletin(p_date date, p_files jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  f jsonb;
  clean jsonb := '[]'::jsonb;
begin
  if not public.is_bulletin_uploader() then
    raise exception '권한이 없습니다.';
  end if;
  if p_date is null or extract(isodow from p_date) <> 7 then
    raise exception '주일 날짜가 아닙니다.';
  end if;
  if exists (select 1 from public.bulletins where bulletin_date = p_date) then
    return 'exists';
  end if;
  if jsonb_typeof(p_files) <> 'array' or jsonb_array_length(p_files) = 0 or jsonb_array_length(p_files) > 20 then
    raise exception '파일 목록이 올바르지 않습니다.';
  end if;
  for f in select * from jsonb_array_elements(p_files) loop
    if coalesce(f->>'path', '') !~ ('^' || to_char(p_date, 'YYYY-MM-DD') || '/nas-[A-Za-z0-9._-]+$') then
      raise exception '파일 경로가 올바르지 않습니다: %', f->>'path';
    end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'bulletins' and o.name = f->>'path') then
      raise exception '올라가지 않은 파일입니다: %', f->>'path';
    end if;
    clean := clean || jsonb_build_object(
      'path', f->>'path',
      'name', left(coalesce(f->>'name', ''), 120),
      'type', case when f->>'path' ~* '\.pdf$' then 'application/pdf' when f->>'path' ~* '\.png$' then 'image/png' else 'image/jpeg' end
    );
  end loop;
  insert into public.bulletins (bulletin_date, title, files) values (p_date, '', clean);
  return 'created';
end;
$$;
revoke execute on function public.nas_register_bulletin(date, jsonb) from public, anon;
grant execute on function public.nas_register_bulletin(date, jsonb) to authenticated;


-- ---------- 4-11. 선교 기도편지 (승인 성도만) --------------------------------
-- 협력선교사 소개(data/missions.ts, 공개)와 선교지(missions)는 code 로 연결 (예: 'F', 'TU', 'C')
-- 실제 선교지 이름은 공개 저장소에 적지 않음 — code 만 코드에 둠
alter table public.missions add column if not exists code text;
create unique index if not exists missions_code_idx on public.missions (code) where code is not null;

create table if not exists public.mission_letters (
  id           uuid primary key default gen_random_uuid(),
  mission_id   uuid not null references public.missions on delete cascade,
  letter_date  date not null,
  title        text not null default '' check (char_length(title) <= 200),
  files        jsonb not null default '[]'::jsonb,       -- [{path, name, type}] (mission-letters 저장소)
  source_key   text unique,                              -- NAS 에서 온 편지: '선교지/파일이름' (중복 방지)
  created_at   timestamptz not null default now()
);
create index if not exists mission_letters_idx on public.mission_letters (mission_id, letter_date desc);

alter table public.mission_letters enable row level security;
drop policy if exists "letters: 승인 성도 조회" on public.mission_letters;
create policy "letters: 승인 성도 조회" on public.mission_letters
  for select to authenticated using (public.is_approved());
drop policy if exists "letters: 관리자 관리" on public.mission_letters;
create policy "letters: 관리자 관리" on public.mission_letters
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 저장소: 비공개, 승인 성도는 서명된 주소로 열람
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mission-letters', 'mission-letters', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "letters: 승인 성도 파일 조회" on storage.objects;
create policy "letters: 승인 성도 파일 조회" on storage.objects
  for select to authenticated using (bucket_id = 'mission-letters' and public.is_approved());
drop policy if exists "letters: 관리자·NAS 업로드" on storage.objects;
create policy "letters: 관리자·NAS 업로드" on storage.objects
  for insert to authenticated with check (bucket_id = 'mission-letters' and (public.is_admin() or public.is_bulletin_uploader()));
drop policy if exists "letters: 관리자 삭제" on storage.objects;
create policy "letters: 관리자 삭제" on storage.objects
  for delete to authenticated using (bucket_id = 'mission-letters' and public.is_admin());

-- NAS: 이미 올린 편지 목록 (중복 업로드 방지)
create or replace function public.nas_letter_keys()
returns setof text language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_bulletin_uploader() then
    raise exception '권한이 없습니다.';
  end if;
  return query select source_key from public.mission_letters where source_key is not null;
end;
$$;
revoke execute on function public.nas_letter_keys() from public, anon;
grant execute on function public.nas_letter_keys() to authenticated;

-- NAS: 편지 등록 (폴더 이름 = 선교지 이름)
create or replace function public.nas_register_mission_letter(p_mission text, p_key text, p_title text, p_date date, p_path text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  mid uuid;
begin
  if not public.is_bulletin_uploader() then
    raise exception '권한이 없습니다.';
  end if;
  select id into mid from public.missions where lower(btrim(name)) = lower(btrim(p_mission));
  if mid is null then
    return 'no-mission';
  end if;
  if exists (select 1 from public.mission_letters where source_key = p_key) then
    return 'exists';
  end if;
  if coalesce(p_path, '') !~ '^nas/[A-Za-z0-9._/-]+$' or p_path like '%..%' then
    raise exception '파일 경로가 올바르지 않습니다.';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'mission-letters' and o.name = p_path) then
    raise exception '올라가지 않은 파일입니다.';
  end if;
  insert into public.mission_letters (mission_id, letter_date, title, files, source_key)
  values (mid, coalesce(p_date, current_date), left(coalesce(p_title, ''), 200),
          jsonb_build_array(jsonb_build_object('path', p_path, 'name', left(coalesce(p_name, ''), 120),
            'type', case when p_path ~* '\.pdf$' then 'application/pdf' when p_path ~* '\.png$' then 'image/png' else 'image/jpeg' end)),
          left(p_key, 300));
  return 'created';
end;
$$;
revoke execute on function public.nas_register_mission_letter(text, text, text, date, text, text) from public, anon;
grant execute on function public.nas_register_mission_letter(text, text, text, date, text, text) to authenticated;


-- ---------- 4-7. 그레이스 가이드 비밀 값 (승인 성도만 열람) -------------
-- 와이파이·출입문·화장실 비밀번호 등. 저장소가 공개이므로 값은 여기에 적지 않고
-- 관리자 > 그레이스 가이드 화면에서 입력합니다.
create table if not exists public.guide_secrets (
  key        text primary key check (key ~ '^[a-z0-9_]{1,40}$'),
  value      text not null check (char_length(value) <= 200),
  updated_at timestamptz not null default now()
);
alter table public.guide_secrets enable row level security;
drop policy if exists "guide_secrets: 승인 성도 조회" on public.guide_secrets;
create policy "guide_secrets: 승인 성도 조회" on public.guide_secrets
  for select to authenticated using (public.is_approved());
drop policy if exists "guide_secrets: 관리자 관리" on public.guide_secrets;
create policy "guide_secrets: 관리자 관리" on public.guide_secrets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- ---------- 5. 교적 사진 저장소 (비공개) ------------------------------
--   * 경로: member-photos/<사용자 id>/photo.jpg
--   * 본인은 자기 폴더만 올리기·보기·지우기, 관리자는 모두 보기
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-photos', 'member-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "member-photos: 본인 업로드" on storage.objects;
create policy "member-photos: 본인 업로드" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'member-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "member-photos: 본인 수정" on storage.objects;
create policy "member-photos: 본인 수정" on storage.objects
  for update to authenticated
  using (bucket_id = 'member-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "member-photos: 본인·관리자 조회" on storage.objects;
create policy "member-photos: 본인·관리자 조회" on storage.objects
  for select to authenticated
  using (bucket_id = 'member-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists "member-photos: 본인·관리자 삭제" on storage.objects;
create policy "member-photos: 본인·관리자 삭제" on storage.objects
  for delete to authenticated
  using (bucket_id = 'member-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));


-- =====================================================================
-- 첫 관리자 지정: 담임목사님이 사이트에서 회원가입(이메일 인증)까지 마친 뒤,
-- 아래 이메일을 바꿔서 이 줄만 따로 실행하세요.
--
-- update public.profiles set role = 'admin', status = 'approved'
-- where email = '담임목사님이메일@example.com';
-- =====================================================================

-- ---------- 4-9. 개역개정 본문 (대한성서공회 사용 허락, 관리자가 파일로 등록) ----------
-- 사이트에는 날짜별 묵상 범위만(daily_readings.scripture) 보이고, 성경 전체는 관리자만 읽음
create table if not exists public.bible_verses (
  book      text not null,          -- 약어 (창, 출 … 계)
  chapter   smallint not null,
  verse     smallint not null,
  verse_to  smallint,               -- 두 절이 합쳐진 경우("18-19")의 끝 절
  text      text not null,
  primary key (book, chapter, verse)
);
alter table public.bible_verses enable row level security;
drop policy if exists "bible: 관리자만" on public.bible_verses;
create policy "bible: 관리자만" on public.bible_verses
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- 보안 정리 (Supabase Security Advisor) ------------------
-- 트리거 전용 함수·쓰지 않는 함수는 API로 직접 부르지 못하게 (트리거는 그대로 동작)
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_profile_columns() from public, anon, authenticated;
revoke execute on function public.reading_reference(date) from public, anon, authenticated;
-- 함수 검색 경로 고정
alter function public.touch_updated_at() set search_path = '';

-- 4-12 협력선교사 가정 사진 (비공개 저장소 mission-photos, 승인 성도만 서명 주소로 열람, 관리자만 올리기)
alter table public.missions add column if not exists photo_path text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mission-photos', 'mission-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "mission-photos: 승인 성도 조회" on storage.objects;
create policy "mission-photos: 승인 성도 조회" on storage.objects
  for select to authenticated using (bucket_id = 'mission-photos' and public.is_approved());
drop policy if exists "mission-photos: 관리자 올리기" on storage.objects;
create policy "mission-photos: 관리자 올리기" on storage.objects
  for insert to authenticated with check (bucket_id = 'mission-photos' and public.is_admin());
drop policy if exists "mission-photos: 관리자 삭제" on storage.objects;
create policy "mission-photos: 관리자 삭제" on storage.objects
  for delete to authenticated using (bucket_id = 'mission-photos' and public.is_admin());

-- 4-13 중보기도제목 (주별, 기도회 영상 끝 '금주의 기도제목'). 등록교인(승인 성도)만 조회, 관리자만 작성
create table if not exists public.prayer_topics (
  week_start date primary key,            -- 그 주 월요일
  period text not null default '',        -- 화면 표기, 예: 2026.12.15-18.
  items text[] not null default '{}',
  video_id text,                          -- 참고한 기도회 영상
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.prayer_topics enable row level security;
drop policy if exists "prayer_topics: 승인 성도 조회" on public.prayer_topics;
create policy "prayer_topics: 승인 성도 조회" on public.prayer_topics for select to authenticated using (public.is_approved());
drop policy if exists "prayer_topics: 관리자 관리" on public.prayer_topics;
create policy "prayer_topics: 관리자 관리" on public.prayer_topics for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4-14 설교 페이지 '다음세대와 함께' 카드 (주일 설교를 가정에서 자녀와 나누는 요약). 누구나 조회, 관리자만 작성
create table if not exists public.next_gen_cards (
  sermon_date date primary key,
  sermon_title text not null default '',
  video_id text,
  theme text not null default '',
  theme_ref text not null default '',
  verse text not null default '',
  verse_ref text not null default '',
  wake text not null default '',   -- 일어날 때
  meal text not null default '',   -- 앉았을 때
  road text not null default '',   -- 길을 갈 때
  sleep text not null default '',  -- 누웠을 때
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.next_gen_cards enable row level security;
drop policy if exists "next_gen_cards: 누구나 조회" on public.next_gen_cards;
create policy "next_gen_cards: 누구나 조회" on public.next_gen_cards for select to anon, authenticated using (true);
drop policy if exists "next_gen_cards: 관리자 관리" on public.next_gen_cards;
create policy "next_gen_cards: 관리자 관리" on public.next_gen_cards for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- 4-15 달란트: 1년 성경일독 체크(본문 하나 1달란트, 한 해 최대 365) + 그날 묵상 노트(하루 1달란트)
--  · 일독표는 코드(src/data/readingPlan.ts)에 있고, 열쇠는 "MM-DD"(2월 29일 없음 → 365개)
--  · 새해(서울 기준 1월 1일)에 체크와 달란트가 새로 시작. 지난해 기록은 남겨 두고 관리자가 연도별로 봄
--  · 묵상 달란트는 따로 저장하지 않고, 묵상 날짜와 '처음 저장한 날(서울)'이 같은 묵상이 있는 날을 셈
-- =====================================================================
create table if not exists public.reading_checks (
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  year       int  not null,
  plan_key   text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, year, plan_key),
  constraint reading_checks_key check (
    plan_key ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
    and plan_key <> '02-29'
    and to_char(to_date('2001-' || plan_key, 'YYYY-MM-DD'), 'MM-DD') = plan_key
  )
);
create index if not exists reading_checks_year_idx on public.reading_checks (year, user_id);

alter table public.reading_checks enable row level security;
drop policy if exists "reading_checks: 본인·관리자 조회" on public.reading_checks;
create policy "reading_checks: 본인·관리자 조회" on public.reading_checks
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "reading_checks: 승인 성도 올해 체크" on public.reading_checks;
create policy "reading_checks: 승인 성도 올해 체크" on public.reading_checks
  for insert to authenticated with check (
    user_id = auth.uid() and public.is_approved()
    and year = extract(year from (now() at time zone 'Asia/Seoul'))::int
  );
drop policy if exists "reading_checks: 본인 올해 체크 풀기" on public.reading_checks;
create policy "reading_checks: 본인 올해 체크 풀기" on public.reading_checks
  for delete to authenticated using (
    user_id = auth.uid() and year = extract(year from (now() at time zone 'Asia/Seoul'))::int
  );

-- 묵상의 처음 저장 시각은 서버 시각으로 고정 (지난 날짜 묵상으로 달란트를 받지 못하게)
create or replace function public.meditations_lock_created()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
  else
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
drop trigger if exists meditations_lock_created on public.meditations;
create trigger meditations_lock_created
  before insert or update on public.meditations
  for each row execute function public.meditations_lock_created();

-- 그날 묵상한 날 수 (본인)
create or replace function public.my_meditation_talents(p_year int)
returns int language sql stable security definer set search_path = public as $$
  select count(distinct meditation_date)::int
  from public.meditations
  where user_id = auth.uid()
    and meditation_date between make_date(p_year, 1, 1) and make_date(p_year, 12, 31)
    and (created_at at time zone 'Asia/Seoul')::date = meditation_date;
$$;
grant execute on function public.my_meditation_talents(int) to authenticated;

-- 관리자 달란트 현황 (묵상 내용은 보지 않고 날 수만)
create or replace function public.talent_summary(p_year int)
returns table (user_id uuid, name text, cell text, reading int, meditation int, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'admin only';
  end if;
  return query
  with r as (
    select c.user_id, count(*)::int as n, max(c.created_at) as last_at
    from public.reading_checks c where c.year = p_year group by c.user_id
  ), m as (
    select d.user_id, count(distinct d.meditation_date)::int as n, max(d.created_at) as last_at
    from public.meditations d
    where d.meditation_date between make_date(p_year, 1, 1) and make_date(p_year, 12, 31)
      and (d.created_at at time zone 'Asia/Seoul')::date = d.meditation_date
    group by d.user_id
  )
  select p.id, p.name, p.cell, coalesce(r.n, 0), coalesce(m.n, 0),
         greatest(r.last_at, m.last_at)
  from public.profiles p
  left join r on r.user_id = p.id
  left join m on m.user_id = p.id
  where p.status = 'approved' and (r.n is not null or m.n is not null);
end;
$$;
grant execute on function public.talent_summary(int) to authenticated;

-- 4-16 협력선교사 소개 글 (승인 성도에게만, missions 는 승인 성도만 조회 — 실제 선교지 이야기는 공개 코드에 적지 않고 여기에)
alter table public.missions add column if not exists intro text not null default '' check (char_length(intro) <= 3000);

-- 4-17 NAS 중보기도제목 등록 (NAS 주보 계정 — 화요일 저녁기도회 PPT 에서 읽음). 그 주가 이미 있으면 건드리지 않음
create or replace function public.nas_register_prayer_topics(p_week date, p_period text, p_items text[])
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_bulletin_uploader() then
    raise exception '권한이 없습니다.';
  end if;
  if p_week is null or extract(isodow from p_week) <> 1 then
    raise exception '주 시작일(월요일)이 올바르지 않습니다.';
  end if;
  if coalesce(cardinality(p_items), 0) = 0 or cardinality(p_items) > 20 then
    raise exception '기도제목 개수가 올바르지 않습니다.';
  end if;
  if exists (select 1 from public.prayer_topics where week_start = p_week) then
    return 'exists';
  end if;
  insert into public.prayer_topics (week_start, period, items)
  values (p_week, left(coalesce(p_period, ''), 40),
          (select array_agg(left(btrim(x), 300)) from unnest(p_items) x where btrim(x) <> ''));
  return 'created';
end;
$$;
revoke execute on function public.nas_register_prayer_topics(date, text, text[]) from public, anon;
grant execute on function public.nas_register_prayer_topics(date, text, text[]) to authenticated;

-- 4-18 관리자 비밀번호 초기화 (이메일을 모르시는 어르신 등, 본인 요청 시) — 임시 비밀번호를 정해 직접 알려 드림
--  · 관리자만, 다른 관리자 계정은 안 됨 · 누가 언제 했는지 기록 (비밀번호 자체는 기록하지 않음)
create table if not exists public.admin_password_resets (
  id         bigint generated always as identity primary key,
  target_id  uuid not null references public.profiles on delete cascade,
  admin_id   uuid default auth.uid() references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_password_resets enable row level security;
drop policy if exists "admin_password_resets: 관리자 조회" on public.admin_password_resets;
create policy "admin_password_resets: 관리자 조회" on public.admin_password_resets
  for select to authenticated using (public.is_admin());

create or replace function public.admin_reset_password(p_user uuid, p_password text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있습니다.';
  end if;
  if char_length(coalesce(p_password, '')) < 8 or char_length(p_password) > 72 then
    raise exception '임시 비밀번호는 8자 이상이어야 합니다.';
  end if;
  if p_user = auth.uid() then
    raise exception '본인 비밀번호는 내 정보에서 바꿔 주세요.';
  end if;
  if exists (select 1 from public.profiles where id = p_user and role = 'admin') then
    raise exception '다른 관리자의 비밀번호는 초기화할 수 없습니다.';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_user;
  if not found then
    raise exception '로그인 계정을 찾지 못했습니다.';
  end if;
  insert into public.admin_password_resets (target_id) values (p_user);
  return 'ok';
end;
$$;
revoke execute on function public.admin_reset_password(uuid, text) from public, anon;
grant execute on function public.admin_reset_password(uuid, text) to authenticated;

-- 4-19 배너 팝업 (송구영신·성탄 등 절기 안내) — 관리자가 문구를 넣어 만듦, 첫 화면에서 묵상 팝업보다 먼저 보임
create table if not exists public.banners (
  id           uuid primary key default gen_random_uuid(),
  theme        text not null default 'night' check (theme in ('night', 'xmas', 'dawn')),
  kicker       text not null default '' check (char_length(kicker) <= 40),   -- 위쪽 작은 글씨
  title        text not null check (char_length(btrim(title)) between 1 and 40),
  subtitle     text not null default '' check (char_length(subtitle) <= 200), -- 한두 줄 문구
  when_text    text not null default '' check (char_length(when_text) <= 60),
  where_text   text not null default '' check (char_length(where_text) <= 60),
  extra        text not null default '' check (char_length(extra) <= 300),
  button_label text not null default '' check (char_length(button_label) <= 30),
  button_href  text not null default '' check (button_href = '' or button_href ~ '^(/[^\s]*|https://[^\s]+)$'),
  start_date   date,
  end_date     date,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.banners enable row level security;
drop policy if exists "banners: 누구나 조회" on public.banners;
create policy "banners: 누구나 조회" on public.banners for select to anon, authenticated using (true);
drop policy if exists "banners: 관리자 관리" on public.banners;
create policy "banners: 관리자 관리" on public.banners for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4-20 교회 소식 새 글 표시(NEW, 3일): 종류별 가장 최근 올린 시각만 알려 줌 (내용 없이 — 중보기도제목도 시각만)
create or replace function public.news_freshness()
returns table (kind text, latest timestamptz)
language sql stable security definer set search_path = public as $$
  select 'notice', max(created_at) from public.notices
  union all select 'bulletin', max(created_at) from public.bulletins
  union all select 'prayers', max(created_at) from public.prayer_topics
  union all select 'album', max(created_at) from public.photo_albums;
$$;
grant execute on function public.news_freshness() to anon, authenticated;
