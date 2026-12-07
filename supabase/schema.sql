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
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (
    id, email, name, phone, birth_date, gender, address, district,
    position, baptism, registered_at, family_note, privacy_agreed_at
  ) values (
    new.id,
    new.email,
    coalesce(m->>'name', ''),
    nullif(m->>'phone', ''),
    nullif(m->>'birth_date', '')::date,
    nullif(m->>'gender', ''),
    nullif(m->>'address', ''),
    nullif(m->>'district', ''),
    nullif(m->>'position', ''),
    nullif(m->>'baptism', ''),
    nullif(m->>'registered_at', '')::date,
    nullif(m->>'family_note', ''),
    nullif(m->>'privacy_agreed_at', '')::timestamptz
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
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    new.status := old.status;
    new.role   := old.role;
    new.memo   := old.memo;
    new.email  := old.email;
    new.registration_stage := old.registration_stage;
    new.cell   := old.cell;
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

drop policy if exists "readings: 승인 성도 조회" on public.daily_readings;
create policy "readings: 승인 성도 조회" on public.daily_readings
  for select using (public.is_approved());

drop policy if exists "readings: 관리자 관리" on public.daily_readings;
create policy "readings: 관리자 관리" on public.daily_readings
  for all using (public.is_admin()) with check (public.is_admin());


-- ---------- 3. 담임목사 해설 ------------------------------------------
create table if not exists public.commentaries (
  reading_date date primary key,
  body         text not null default '',
  author_id    uuid references public.profiles on delete set null,
  updated_at   timestamptz not null default now()
);

alter table public.commentaries enable row level security;

drop policy if exists "commentaries: 승인 성도 조회" on public.commentaries;
create policy "commentaries: 승인 성도 조회" on public.commentaries
  for select using (public.is_approved());

drop policy if exists "commentaries: 관리자 관리" on public.commentaries;
create policy "commentaries: 관리자 관리" on public.commentaries
  for all using (public.is_admin()) with check (public.is_admin());


-- ---------- 4. 성도 개인 묵상 기록 (본인만 볼 수 있음) ------------------
create table if not exists public.journals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles on delete cascade,
  reading_date date not null,
  body         text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, reading_date)
);

alter table public.journals enable row level security;

drop policy if exists "journals: 본인만" on public.journals;
create policy "journals: 본인만" on public.journals
  for all using (user_id = auth.uid() and public.is_approved())
  with check (user_id = auth.uid() and public.is_approved());


-- =====================================================================
-- 첫 관리자 지정: 담임목사님이 사이트에서 회원가입(이메일 인증)까지 마친 뒤,
-- 아래 이메일을 바꿔서 이 줄만 따로 실행하세요.
--
-- update public.profiles set role = 'admin', status = 'approved'
-- where email = '담임목사님이메일@example.com';
-- =====================================================================
