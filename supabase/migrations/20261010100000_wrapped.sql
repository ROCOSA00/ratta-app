-- =========================================================
-- Ratta Wrapped 2.0
-- =========================================================
-- 1. wrapped_chat_stats(): las cuentas del chat para el Wrapped (palabras,
--    emojis, «te quiero», risas, hora punta, racha…). Se hacen aquí porque
--    son miles de mensajes y la API solo devuelve 1000 filas por consulta.
--    Con los permisos de quien llama: la RLS de messages se aplica igual.
-- 2. wrapped_announcements + wrapped_tick(): la notificación de «¡Ya está
--    aquí vuestro Wrapped!», una sola vez por espacio y edición. Se programa
--    aparte, con la app ya publicada (supabase/setup/wrapped_aviso.sql).

-- =========================================================
-- 1. Estadísticas del chat
-- =========================================================
create or replace function public.wrapped_chat_stats(p_space_id uuid, p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if p_space_id is null or not public.is_space_member(p_space_id) then
    return null;
  end if;

  with m as (
    select sender_id, body, image_path, created_at,
           (created_at at time zone 'Europe/Madrid') as local_at
    from public.messages
    where space_id = p_space_id
      and created_at >= p_from
      and created_at < p_to
  ),
  per_sender as (
    select sender_id,
           count(*) as messages,
           count(*) filter (where image_path is not null) as photos,
           count(*) filter (where body ~* '\m(te quiero|te amo|te adoro|te kiero|tqm|tq)\M') as love,
           count(*) filter (where body ~* '\m(j[aeis]){2,}|\mxd+\M|😂|🤣') as laughs,
           count(*) filter (where extract(hour from local_at) < 6) as night
    from m
    group by sender_id
  ),
  hours as (
    select extract(hour from local_at)::int as h, count(*) as c
    from m
    group by 1
  ),
  days as (
    select local_at::date as d, count(*) as c
    from m
    group by 1
  ),
  -- Días seguidos con algún mensaje: huecos e islas.
  islands as (
    select d, d - (row_number() over (order by d))::int as grp
    from days
  ),
  streak as (
    select count(*) as len, min(d) as since, max(d) as until
    from islands
    group by grp
    order by count(*) desc, max(d) desc
    limit 1
  ),
  words as (
    select lower(w) as w, count(*) as c
    from m, regexp_split_to_table(m.body, '[^a-zA-Z0-9áéíóúüñÁÉÍÓÚÜÑ]+') as w
    where m.image_path is null
      and char_length(w) >= 3
      and w !~ '^[0-9]+$'
    group by 1
    order by 2 desc, 1
    limit 250
  ),
  -- Emojis sueltos (sin los tonos de piel, que van aparte en Unicode).
  emojis as (
    select e[1] as e, count(*) as c
    from m, regexp_matches(m.body, '([\U0001F300-\U0001F3FA\U0001F400-\U0001FAFF☀-➿])', 'g') as e
    group by 1
    order by 2 desc, 1
    limit 10
  ),
  first_msg as (
    select sender_id, left(body, 160) as body, created_at
    from m
    where image_path is null
    order by created_at
    limit 1
  )
  select jsonb_build_object(
    'per_sender', coalesce((select jsonb_agg(to_jsonb(p)) from per_sender p), '[]'::jsonb),
    'hours', (select jsonb_agg(coalesce((select c from hours where h = g), 0) order by g) from generate_series(0, 23) g),
    'busiest_day', (select jsonb_build_object('day', d, 'count', c) from days order by c desc, d limit 1),
    'active_days', (select count(*) from days),
    'streak', (select jsonb_build_object('days', len, 'since', since, 'until', until) from streak),
    'words', coalesce((select jsonb_agg(jsonb_build_object('w', w, 'c', c) order by c desc, w) from words), '[]'::jsonb),
    'emojis', coalesce((select jsonb_agg(jsonb_build_object('e', e, 'c', c) order by c desc, e) from emojis), '[]'::jsonb),
    'first', (select jsonb_build_object('sender_id', sender_id, 'body', body, 'at', created_at) from first_msg)
  )
  into v_result;

  return v_result;
end;
$$;

revoke execute on function public.wrapped_chat_stats(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.wrapped_chat_stats(uuid, timestamptz, timestamptz) to authenticated;

-- =========================================================
-- 2. El aviso de «¡Ya está aquí vuestro Wrapped!»
-- =========================================================
create table public.wrapped_announcements (
  space_id uuid not null references public.spaces (id) on delete cascade,
  -- "2026" (el del año) o "aniversario-1" (el del primer aniversario).
  edition text not null check (edition ~ '^([0-9]{4}|aniversario-[0-9]{1,2})$'),
  sent_at timestamptz not null default now(),
  primary key (space_id, edition)
);

alter table public.wrapped_announcements enable row level security;

-- Se puede ver; solo lo escribe wrapped_tick().
create policy "wrapped_announcements_select_member"
on public.wrapped_announcements for select to authenticated
using (public.is_space_member(space_id));

-- Cada hora (ver supabase/setup/wrapped_aviso.sql), de 10:00 a 22:59 de
-- Madrid. El calendario es el mismo que en src/lib/wrapped/period.ts:
-- * del 1 de diciembre al 31 de enero, el Wrapped del año (el de diciembre);
-- * la semana del aniversario (del 6 al 12 de marzo, desde 2027), el del
--   año de pareja que acaba de terminar (empezasteis el 6 de marzo de 2026).
create or replace function public.wrapped_tick()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamp := now() at time zone 'Europe/Madrid';
  v_today date := v_now::date;
  v_month int := extract(month from v_today)::int;
  v_day int := extract(day from v_today)::int;
  v_kind text;
  v_year int;
  v_edition text;
  v_space record;
  v_targets jsonb;
  v_secret text;
begin
  if extract(hour from v_now) < 10 or extract(hour from v_now) >= 23 then
    return;
  end if;

  if v_month = 3 and v_day between 6 and 12 and extract(year from v_today) > 2026 then
    v_kind := 'anniversary';
    v_year := extract(year from v_today)::int - 2026;
    v_edition := 'aniversario-' || v_year;
  elsif v_month = 12 then
    v_kind := 'year';
    v_year := extract(year from v_today)::int;
    v_edition := v_year::text;
  elsif v_month = 1 then
    v_kind := 'year';
    v_year := extract(year from v_today)::int - 1;
    v_edition := v_year::text;
  else
    return;
  end if;

  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'moment_cron_secret';
  if v_secret is null then
    return;
  end if;

  for v_space in select id from public.spaces loop
    -- Una sola vez por espacio y edición.
    insert into public.wrapped_announcements (space_id, edition)
    values (v_space.id, v_edition)
    on conflict (space_id, edition) do nothing;
    if not found then
      continue;
    end if;

    -- A los dos.
    select coalesce(
             jsonb_agg(jsonb_build_object('endpoint', ps.endpoint, 'p256dh', ps.p256dh, 'auth', ps.auth)),
             '[]'::jsonb
           )
      into v_targets
    from public.push_subscriptions ps
    join public.space_members sm on sm.user_id = ps.user_id
    where sm.space_id = v_space.id;

    if jsonb_array_length(v_targets) > 0 then
      perform net.http_post(
        url := 'https://ratta-app.vercel.app/api/wrapped',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || v_secret
        ),
        body := jsonb_build_object('targets', v_targets, 'kind', v_kind, 'year', v_year),
        timeout_milliseconds := 10000
      );
    end if;
  end loop;
end;
$$;

revoke all on function public.wrapped_tick() from public, anon, authenticated;
