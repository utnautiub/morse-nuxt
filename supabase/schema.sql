-- =====================================================================
-- Morse: hệ thống tài khoản, đơn vị, đồng bộ, theo dõi trực tuyến, kiểm tra.
-- Chạy toàn bộ tệp này trong Supabase → SQL Editor (chạy lại nhiều lần được).
-- Xem docs/TRIEN-KHAI-SUPABASE.md.
--
-- Vai trò:
--   admin        quản trị hệ thống: tạo đơn vị, cán bộ, xem mọi học viên trong đơn vị
--   company      đại đội: CHỈ XEM số liệu các trung đội thuộc đại đội
--   platoon      trung đội: quản lý sát học viên trong trung đội, giao kiểm tra
--   student      học viên thuộc một trung đội
--   independent  người dùng tự đăng ký: không thuộc đơn vị, không ai xem được dữ liệu
--
-- Nguyên tắc: mọi thao tác GHI quan trọng (tạo tài khoản, giao bài, chấm điểm)
-- đi qua server Nuxt (service role, tự kiểm tra quyền). Trình duyệt chỉ được
-- đọc theo RLS và ghi dữ liệu luyện tập / trạng thái của CHÍNH MÌNH.
-- =====================================================================


do $$ begin
  create type public.app_role as enum ('admin', 'company', 'platoon', 'student', 'independent');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- đơn vị
create table if not exists public.units (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 80),
  kind        text not null check (kind in ('battalion', 'company', 'platoon')),
  parent_id   uuid references public.units(id) on delete restrict,
  created_at  timestamptz not null default now(),
  unique (parent_id, name)
);
create index if not exists units_parent_idx on public.units(parent_id);
-- Chỉ tiêu luyện tập do cán bộ đặt: {"min": 20, "acc": 0.9, "note": "..."} (null = chưa đặt).
alter table public.units add column if not exists target jsonb;

-- ---------------------------------------------------------------- hồ sơ
create table if not exists public.profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  username              text not null unique check (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  full_name             text not null default '' check (length(full_name) <= 80),
  rank                  text not null default '' check (length(rank) <= 40),
  role                  public.app_role not null default 'independent',
  unit_id               uuid references public.units(id) on delete set null,
  must_change_password  boolean not null default false,
  disabled              boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- người dùng tự do không thuộc đơn vị; học viên và cán bộ đơn vị phải có đơn vị
  constraint profiles_unit_rule check (
    (role = 'independent' and unit_id is null) or role = 'admin' or (role in ('company', 'platoon', 'student') and unit_id is not null)
  )
);
create index if not exists profiles_unit_idx on public.profiles(unit_id);
-- Người dùng tự do tự chọn có hiện tên trên bảng xếp hạng "Người tự học" hay không (mặc định: không).
alter table public.profiles add column if not exists leaderboard_opt_in boolean not null default false;

-- ---------------------------------------------------------------- dữ liệu luyện tập (giao thức đồng bộ cũ, theo tài khoản)
create sequence if not exists public.user_records_seq;
create table if not exists public.user_records (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  id          text not null check (length(id) <= 120),
  type        text not null check (length(type) <= 40),
  data        jsonb,
  updated_at  bigint not null,
  deleted     boolean not null default false,
  seq         bigint not null default nextval('public.user_records_seq'),
  primary key (user_id, id)
);
create index if not exists user_records_seq_idx on public.user_records(user_id, seq);
create index if not exists user_records_type_idx on public.user_records(user_id, type, updated_at desc);

-- ---------------------------------------------------------------- trạng thái trực tuyến
create table if not exists public.presence (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  page        text not null default '' check (length(page) <= 120),
  label       text not null default '' check (length(label) <= 160),
  activity    jsonb not null default '{}'::jsonb,
  idle        boolean not null default false,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- kiểm tra
create table if not exists public.exams (
  id            uuid primary key default gen_random_uuid(),
  created_by    uuid not null references public.profiles(id) on delete cascade,
  unit_id       uuid not null references public.units(id) on delete cascade,
  title         text not null check (length(title) between 1 and 120),
  mode          text not null check (mode in ('basic', 'advanced')),
  speed         int  not null check (speed between 5 and 250),
  per_stage     int  not null default 30 check (per_stage between 5 and 60),
  status        text not null default 'open' check (status in ('open', 'closed')),
  created_at    timestamptz not null default now()
);
create index if not exists exams_unit_idx on public.exams(unit_id, created_at desc);

-- Đáp án: KHÔNG có chính sách đọc cho trình duyệt; chỉ server (service role) dùng.
create table if not exists public.exam_keys (
  exam_id   uuid primary key references public.exams(id) on delete cascade,
  letters   text not null,
  digits    text not null
);

create table if not exists public.exam_assignments (
  id            uuid primary key default gen_random_uuid(),
  exam_id       uuid not null references public.exams(id) on delete cascade,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  status        text not null default 'sent' check (status in ('sent', 'started', 'submitted', 'cancelled')),
  score         numeric(5, 2),
  acc           numeric(6, 4),
  correct       int,
  wrong         int,
  n             int,
  grade         text,
  per           jsonb,
  conf          jsonb,
  responses     jsonb,
  blur_count    int not null default 0,
  duration_s    int,
  created_at    timestamptz not null default now(),
  started_at    timestamptz,
  submitted_at  timestamptz,
  unique (exam_id, user_id)
);
create index if not exists exam_assignments_user_idx on public.exam_assignments(user_id, created_at desc);
-- Bài làm dở (máy học viên tự lưu vài giây một lần) — khi cán bộ đóng bài, hệ thống chấm phần này.
alter table public.exam_assignments add column if not exists draft jsonb;
alter table public.exam_assignments add column if not exists draft_at timestamptz;
-- true = hệ thống thu bài khi cán bộ đóng bài (học viên chưa tự nộp).
alter table public.exam_assignments add column if not exists auto_submitted boolean not null default false;

-- ---------------------------------------------------------------- mật khẩu tạm (do cán bộ cấp)
-- Lưu MÃ HÓA (AES-256-GCM, khóa chỉ có ở server) cho tới khi người dùng tự đổi mật khẩu,
-- để cán bộ tải lại danh sách khi lỡ làm mất. Trình duyệt không đọc được bảng này.
create table if not exists public.temp_passwords (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  secret      text not null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------- nhật ký thao tác
create table if not exists public.audit_log (
  id         bigserial primary key,
  actor_id   uuid references public.profiles(id) on delete set null,
  action     text not null,
  target     text,
  detail     jsonb not null default '{}'::jsonb,
  at         timestamptz not null default now()
);
create index if not exists audit_log_at_idx on public.audit_log(at desc);

-- =====================================================================
-- Hàm phân quyền (security definer để tránh đệ quy RLS trên profiles)
-- =====================================================================
create or replace function public.my_profile() returns public.profiles
language sql stable security definer set search_path = public as $$
  select * from public.profiles where id = auth.uid() and not disabled
$$;

/** Người đang đăng nhập có được XEM dữ liệu học tập của `target` không. */
create or replace function public.can_view_user(target uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select target = auth.uid() or exists (
    select 1
    from public.profiles me
    join public.profiles t on t.id = target
    left join public.units tu on tu.id = t.unit_id
    where me.id = auth.uid() and not me.disabled
      and t.role <> 'independent'                      -- người dùng tự do: không ai quản lý
      and (
        me.role = 'admin'
        or (me.role = 'platoon' and t.role = 'student' and t.unit_id = me.unit_id)
        or (me.role = 'company' and t.role in ('student', 'platoon')
            and (t.unit_id = me.unit_id or tu.parent_id = me.unit_id))
      )
  )
$$;

/** Đơn vị `u` có nằm trong phạm vi xem của người đang đăng nhập không. */
create or replace function public.can_view_unit(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles me left join public.units x on x.id = u
    where me.id = auth.uid() and not me.disabled and (
      me.role = 'admin'
      or me.unit_id = u
      or (me.role = 'company' and x.parent_id = me.unit_id)
    )
  )
$$;

-- =====================================================================
-- Bảng xếp hạng: chỉ trả số liệu ĐÃ TỔNG HỢP (không lộ chi tiết buổi luyện) trong phạm vi được xem
--   platoon     : học viên một trung đội (học viên/cán bộ TĐ: trung đội của mình; ĐĐ, quản trị: chọn)
--   company     : học viên cả đại đội  (học viên/cán bộ: đại đội của mình; quản trị: chọn)
--   all         : học viên toàn hệ thống (chỉ quản trị)
--   independent : người dùng tự do đã đồng ý hiện tên (người dùng tự do và quản trị xem)
-- =====================================================================
create or replace function public.jnum(j jsonb, k text) returns numeric
language sql immutable as $$ select case when jsonb_typeof(j -> k) = 'number' then (j ->> k)::numeric end $$;

create or replace function public.leaderboard(p_scope text, p_unit uuid default null, p_days int default 7)
returns table (
  user_id uuid, full_name text, rank text, unit_name text, is_me boolean,
  minutes numeric, sessions int, chars int, acc numeric, best_cpm numeric, active_days int,
  exam_avg numeric, exam_count int
)
language plpgsql stable security definer set search_path = public as $$
declare
  me public.profiles;
  v_since bigint;
  v_units uuid[];
  v_company uuid;
begin
  select * into me from public.profiles where id = auth.uid() and not disabled;
  if me.id is null then raise exception 'not_allowed'; end if;
  p_days := least(greatest(coalesce(p_days, 7), 1), 365);
  v_since := (extract(epoch from now()) * 1000)::bigint - p_days::bigint * 86400000;

  if p_scope = 'platoon' then
    if me.role in ('student', 'platoon') then v_units := array[me.unit_id];
    elsif me.role = 'admin' then v_units := array(select id from public.units where id = p_unit and kind = 'platoon');
    elsif me.role = 'company' then v_units := array(select id from public.units where id = p_unit and kind = 'platoon' and parent_id = me.unit_id);
    end if;
  elsif p_scope = 'company' then
    if me.role in ('student', 'platoon') then select parent_id into v_company from public.units where id = me.unit_id;
    elsif me.role = 'company' then v_company := me.unit_id;
    elsif me.role = 'admin' then v_company := p_unit;
    end if;
    v_units := array(select id from public.units where parent_id = v_company and kind = 'platoon');
  elsif p_scope = 'all' then
    if me.role = 'admin' then v_units := array(select id from public.units where kind = 'platoon'); end if;
  elsif p_scope = 'independent' then
    if me.role not in ('independent', 'admin') then raise exception 'not_allowed'; end if;
  else
    raise exception 'bad_scope';
  end if;

  return query
  with members as (
    select pr.id, pr.full_name, pr.rank, pr.unit_id from public.profiles pr
    where not pr.disabled and (
      (p_scope = 'independent' and pr.role = 'independent' and (pr.leaderboard_opt_in or pr.id = me.id))
      or (p_scope <> 'independent' and pr.role = 'student' and pr.unit_id = any(coalesce(v_units, '{}')))
    )
  ),
  s as (
    select r.user_id as uid,
      sum(coalesce(public.jnum(r.data, 'sec'), 0)) / 60 as minutes,
      count(*)::int as sessions,
      sum(coalesce(public.jnum(r.data, 'n'), 0))::int as chars,
      sum(coalesce(public.jnum(r.data, 'acc'), 0) * coalesce(public.jnum(r.data, 'n'), 0)) as ok,
      max(case when public.jnum(r.data, 'acc') >= 0.9 then public.jnum(r.data, 'cpm') end) as best_cpm,
      count(distinct to_char(to_timestamp(public.jnum(r.data, 'ts') / 1000) at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD'))::int as active_days
    from public.user_records r join members m on m.id = r.user_id
    where r.type = 'session' and not r.deleted and r.updated_at >= v_since and public.jnum(r.data, 'ts') >= v_since
    group by r.user_id
  ),
  e as (
    select a.user_id as uid, avg(a.score) as exam_avg, count(*)::int as exam_count
    from public.exam_assignments a join members m on m.id = a.user_id
    where a.status = 'submitted' and a.submitted_at >= now() - make_interval(days => p_days)
    group by a.user_id
  )
  select m.id, m.full_name, m.rank, u.name, m.id = me.id,
    round(coalesce(s.minutes, 0), 1), coalesce(s.sessions, 0), coalesce(s.chars, 0),
    case when coalesce(s.chars, 0) > 0 then round(s.ok / s.chars, 4) end,
    round(s.best_cpm, 1), coalesce(s.active_days, 0),
    round(e.exam_avg, 2), coalesce(e.exam_count, 0)
  from members m
  left join s on s.uid = m.id
  left join e on e.uid = m.id
  left join public.units u on u.id = m.unit_id;
end $$;

-- =====================================================================
-- Đồng bộ: một lần gọi = đẩy bản ghi chưa gửi + kéo bản ghi mới (bản updatedAt lớn hơn thắng)
-- =====================================================================
create or replace function public.sync_records(p_records jsonb, p_since bigint, p_pull boolean default true)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  uid uuid := auth.uid();
  r jsonb;
  mine text[] := '{}';
  n int;
  out_records jsonb := '[]'::jsonb;
  max_seq bigint;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if jsonb_array_length(coalesce(p_records, '[]'::jsonb)) > 500 then raise exception 'too many records'; end if;

  for r in select * from jsonb_array_elements(coalesce(p_records, '[]'::jsonb)) loop
    if (r->>'id') is null or (r->>'updatedAt') is null or r->>'type' = 'meta' then continue; end if;
    insert into public.user_records as t (user_id, id, type, data, updated_at, deleted)
    values (uid, r->>'id', coalesce(r->>'type', 'pref'), r->'data', (r->>'updatedAt')::bigint, coalesce((r->>'deleted')::boolean, false))
    on conflict (user_id, id) do update
      set type = excluded.type, data = excluded.data, updated_at = excluded.updated_at,
          deleted = excluded.deleted, seq = nextval('public.user_records_seq')
      where t.updated_at < excluded.updated_at;
    get diagnostics n = row_count;
    if n > 0 then mine := array_append(mine, r->>'id'); end if;
  end loop;

  select coalesce(max(seq), 0) into max_seq from public.user_records where user_id = uid;
  if p_pull then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'type', type, 'data', data, 'updatedAt', updated_at, 'deleted', deleted) order by seq), '[]'::jsonb)
    into out_records
    from public.user_records
    where user_id = uid and seq > coalesce(p_since, 0) and not (id = any(mine));
  end if;
  return jsonb_build_object('seq', max_seq, 'records', out_records);
end $$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table public.units            enable row level security;
alter table public.profiles         enable row level security;
alter table public.user_records     enable row level security;
alter table public.presence         enable row level security;
alter table public.exams            enable row level security;
alter table public.exam_keys        enable row level security;
alter table public.exam_assignments enable row level security;
alter table public.audit_log        enable row level security;
alter table public.temp_passwords   enable row level security;

-- Quyền ở mức bảng/cột: trình duyệt chỉ được làm những việc tối thiểu.
revoke all on public.units, public.profiles, public.user_records, public.presence,
  public.exams, public.exam_keys, public.exam_assignments, public.audit_log, public.temp_passwords from anon, authenticated;
grant select on public.units, public.profiles, public.user_records, public.presence, public.exams, public.exam_assignments to authenticated;
grant insert, update on public.user_records to authenticated;
grant insert, update on public.presence to authenticated;
grant update (full_name, rank, leaderboard_opt_in, updated_at) on public.profiles to authenticated;
grant usage on sequence public.user_records_seq to authenticated;
grant execute on function public.sync_records(jsonb, bigint, boolean) to authenticated;
grant execute on function public.can_view_user(uuid), public.can_view_unit(uuid), public.my_profile() to authenticated;
grant execute on function public.leaderboard(text, uuid, int) to authenticated;
revoke execute on function public.leaderboard(text, uuid, int) from anon, public;
revoke execute on function public.sync_records(jsonb, bigint, boolean) from anon, public;

drop policy if exists units_read on public.units;
create policy units_read on public.units for select to authenticated using (true);

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (public.can_view_user(id));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists records_read on public.user_records;
create policy records_read on public.user_records for select to authenticated using (public.can_view_user(user_id));
drop policy if exists records_insert on public.user_records;
create policy records_insert on public.user_records for insert to authenticated with check (user_id = auth.uid());
drop policy if exists records_update on public.user_records;
create policy records_update on public.user_records for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists presence_read on public.presence;
create policy presence_read on public.presence for select to authenticated using (public.can_view_user(user_id));
drop policy if exists presence_insert on public.presence;
create policy presence_insert on public.presence for insert to authenticated with check (user_id = auth.uid());
drop policy if exists presence_update on public.presence;
create policy presence_update on public.presence for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists exams_read on public.exams;
create policy exams_read on public.exams for select to authenticated using (
  public.can_view_unit(unit_id)
  or exists (select 1 from public.exam_assignments a where a.exam_id = exams.id and a.user_id = auth.uid())
);

drop policy if exists assignments_read on public.exam_assignments;
create policy assignments_read on public.exam_assignments for select to authenticated using (public.can_view_user(user_id));

-- exam_keys, audit_log, temp_passwords: không có chính sách cho authenticated ⇒ trình duyệt không đọc được.

-- =====================================================================
-- Realtime: học viên nhận bài kiểm tra ngay khi được giao
-- =====================================================================
do $$ begin
  alter publication supabase_realtime add table public.exam_assignments;
exception when duplicate_object then null; when undefined_object then null; end $$;
-- Bảng theo dõi của cán bộ cập nhật NGAY khi học viên đổi trang / vào bài (RLS vẫn lọc người được xem).
do $$ begin
  alter publication supabase_realtime add table public.presence;
exception when duplicate_object then null; when undefined_object then null; end $$;
