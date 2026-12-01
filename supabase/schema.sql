-- InfoBarrio · esquema inicial para Supabase (Postgres).
-- Se ejecuta UNA vez en: Supabase → SQL Editor → New query → pegar todo → Run.
-- Es seguro volver a ejecutarlo: usa "if not exists" / "or replace" donde se puede.
--
-- Identidad: la app usa inicio de sesión anónimo de Supabase (un usuario por dispositivo, sin
-- registro). Esas sesiones tienen el rol "authenticated", y todas las reglas (RLS) se apoyan en auth.uid().

-- ───────────── Tablas ─────────────

create table if not exists public.alerts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category     text not null check (category in ('seguridad', 'transito', 'cultura', 'comercio', 'servicios')),
  -- Mismos límites que el editor de la app (compartir.tsx).
  title        text not null check (char_length(title) between 5 and 60),
  description  text not null check (char_length(description) between 10 and 400),
  image_path   text,  -- ruta dentro del bucket "alert-images"
  latitude     double precision not null check (latitude between -90 and 90),
  longitude    double precision not null check (longitude between -180 and 180),
  author_name  text not null default 'Vecino' check (char_length(author_name) <= 40),
  created_at   timestamptz not null default now()
);

create index if not exists alerts_geo_idx on public.alerts (latitude, longitude);
create index if not exists alerts_created_idx on public.alerts (created_at desc);

-- Un voto por usuario y alerta: la clave primaria compuesta lo garantiza.
create table if not exists public.validations (
  alert_id   uuid not null references public.alerts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alert_id, user_id)
);

create table if not exists public.reports (
  alert_id   uuid not null references public.alerts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason     text check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (alert_id, user_id)
);

-- Tipo de reporte: pesa distinto al moderar (ver alerts_feed). Los reportes anteriores cuentan como 'falsa'.
alter table public.reports add column if not exists kind text not null default 'falsa'
  check (kind in ('falsa', 'ofensivo', 'spam', 'ubicacion'));

-- ───────────── Vista que usa la app para listar ─────────────
-- Trae los contadores de validaciones y reportes (total y por tipo) y oculta las alertas moderadas.
-- Se ejecuta con los permisos de su dueño a propósito: así los contadores son exactos sin exponer
-- quién votó ni quién reportó.
--
-- Regla de ocultación (la misma que isHidden() en src/lib/store.tsx):
--   · contenido ofensivo: 2 o más reportes la ocultan, aunque tenga validaciones;
--   · información falsa + spam: se oculta con 3 o más reportes Y más reportes que validaciones,
--     así una noticia confirmada por varios vecinos no cae por unos pocos reportes;
--   · ubicación incorrecta: no oculta (la noticia puede ser cierta); solo se cuenta.
create or replace view public.alerts_feed as
select
  a.*,
  val.n::int            as validations,
  rep.total::int        as reports,
  rep.falsa::int        as reports_falsa,
  rep.ofensivo::int     as reports_ofensivo,
  rep.spam::int         as reports_spam,
  rep.ubicacion::int    as reports_ubicacion
from public.alerts a
cross join lateral (
  select count(*) as n from public.validations v where v.alert_id = a.id
) val
cross join lateral (
  select
    count(*)                                  as total,
    count(*) filter (where r.kind = 'falsa')     as falsa,
    count(*) filter (where r.kind = 'ofensivo')  as ofensivo,
    count(*) filter (where r.kind = 'spam')      as spam,
    count(*) filter (where r.kind = 'ubicacion') as ubicacion
  from public.reports r where r.alert_id = a.id
) rep
where not (
  rep.ofensivo >= 2
  or (rep.falsa + rep.spam >= 3 and rep.falsa + rep.spam > val.n)
);

-- Para moderar a mano desde el panel de Supabase (Table Editor / SQL Editor): alertas con al menos
-- un reporte, ocultas o no, las más reportadas primero. Nadie de la app puede leerla.
create or replace view public.alerts_reported as
select
  a.id, a.created_at, a.category, a.title, a.description, a.author_name, a.user_id,
  val.n::int         as validations,
  rep.total::int     as reports,
  rep.falsa::int     as reports_falsa,
  rep.ofensivo::int  as reports_ofensivo,
  rep.spam::int      as reports_spam,
  rep.ubicacion::int as reports_ubicacion,
  (
    rep.ofensivo >= 2
    or (rep.falsa + rep.spam >= 3 and rep.falsa + rep.spam > val.n)
  ) as oculta
from public.alerts a
cross join lateral (
  select count(*) as n from public.validations v where v.alert_id = a.id
) val
cross join lateral (
  select
    count(*)                                  as total,
    count(*) filter (where r.kind = 'falsa')     as falsa,
    count(*) filter (where r.kind = 'ofensivo')  as ofensivo,
    count(*) filter (where r.kind = 'spam')      as spam,
    count(*) filter (where r.kind = 'ubicacion') as ubicacion
  from public.reports r where r.alert_id = a.id
) rep
where rep.total > 0
order by rep.total desc, a.created_at desc;

-- ───────────── Seguridad por filas (RLS) ─────────────

alter table public.alerts      enable row level security;
alter table public.validations enable row level security;
alter table public.reports     enable row level security;

-- Alertas: cualquiera con sesión las lee; solo publicas como vos mismo; solo borras las tuyas.
drop policy if exists "alerts_select" on public.alerts;
create policy "alerts_select" on public.alerts for select to authenticated using (true);

-- La clave anon va dentro de la app, así que cualquiera puede hablar con la API sin pasar por ella:
-- por eso se valida aquí lo que la app ya garantiza. La foto solo puede ser un archivo propio del
-- bucket (nunca una URL externa) y cada usuario puede publicar como máximo 10 alertas por hora.
drop policy if exists "alerts_insert_own" on public.alerts;
create policy "alerts_insert_own" on public.alerts for insert to authenticated
  with check (
    user_id = auth.uid()
    and (image_path is null or image_path like auth.uid()::text || '/%')
    and (
      select count(*) from public.alerts a
      where a.user_id = auth.uid() and a.created_at > now() - interval '1 hour'
    ) < 10
  );

drop policy if exists "alerts_delete_own" on public.alerts;
create policy "alerts_delete_own" on public.alerts for delete to authenticated
  using (user_id = auth.uid());

-- Validaciones: ves solo las tuyas (para saber qué ya validaste) y no puedes validar tu propia alerta.
drop policy if exists "validations_select_own" on public.validations;
create policy "validations_select_own" on public.validations for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "validations_insert_others" on public.validations;
create policy "validations_insert_others" on public.validations for insert to authenticated
  with check (
    user_id = auth.uid()
    and not exists (select 1 from public.alerts a where a.id = alert_id and a.user_id = auth.uid())
  );

-- Reportes: igual que las validaciones.
drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own" on public.reports for select to authenticated
  using (user_id = auth.uid());

-- Además, máximo 20 reportes por usuario cada 24 h: frena a quien reporta en masa para tumbar noticias.
drop policy if exists "reports_insert_others" on public.reports;
create policy "reports_insert_others" on public.reports for insert to authenticated
  with check (
    user_id = auth.uid()
    and not exists (select 1 from public.alerts a where a.id = alert_id and a.user_id = auth.uid())
    and (
      select count(*) from public.reports r
      where r.user_id = auth.uid() and r.created_at > now() - interval '1 day'
    ) < 20
  );

-- La vista solo se lee; nadie escribe a través de ella.
revoke all on public.alerts_feed from anon, authenticated;
grant select on public.alerts_feed to authenticated;

-- La vista de moderación es solo para el panel de Supabase (rol postgres): la app no la ve.
revoke all on public.alerts_reported from anon, authenticated;

-- ───────────── Imágenes (Storage) ─────────────
-- Bucket público de lectura; cada usuario sube solo dentro de su propia carpeta (<user_id>/...).

insert into storage.buckets (id, name, public)
values ('alert-images', 'alert-images', true)
on conflict (id) do nothing;

drop policy if exists "alert_images_read" on storage.objects;
create policy "alert_images_read" on storage.objects for select
  using (bucket_id = 'alert-images');

drop policy if exists "alert_images_upload_own_folder" on storage.objects;
create policy "alert_images_upload_own_folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'alert-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────── Tiempo real ─────────────
-- Para que la app reciba alertas nuevas sin recargar.
do $$
begin
  alter publication supabase_realtime add table public.alerts;
exception when duplicate_object then null;
end $$;

-- ───────────── Perfil ─────────────
create table if not exists public.profiles (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  alias       text check (char_length(trim(alias)) between 1 and 40),
  avatar_path text check (avatar_path like user_id::text || '/%'),
  updated_at  timestamptz not null default now()
);

-- Un alias identifica a un vecino: no puede repetirse (sin distinguir mayúsculas ni espacios).
create unique index if not exists profiles_alias_unique on public.profiles (lower(trim(alias))) where alias is not null;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Solo cuentas registradas.
drop policy if exists "profiles_registered_only" on public.profiles;
create policy "profiles_registered_only" on public.profiles as restrictive for all to authenticated
  using (((select auth.jwt()) ->> 'is_anonymous')::boolean is false)
  with check (((select auth.jwt()) ->> 'is_anonymous')::boolean is false);

-- El autor de cada alerta nueva lo decide el servidor, no la app.
create or replace function public.set_alert_author()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_name := coalesce(
    (select trim(p.alias) from public.profiles p where p.user_id = new.user_id), 'Vecino');
  return new;
end;
$$;
revoke all on function public.set_alert_author() from public, anon, authenticated;

drop trigger if exists alerts_set_author on public.alerts;
create trigger alerts_set_author before insert on public.alerts
  for each row execute function public.set_alert_author();

-- Avatares: se ven por su URL; cada uno gestiona solo su carpeta.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_select_own" on storage.objects;
create policy "avatars_select_own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_insert_own" on storage.objects;
create policy "avatars_insert_own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_delete_own" on storage.objects;
create policy "avatars_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "alert_images_delete_own" on storage.objects;
create policy "alert_images_delete_own" on storage.objects for delete to authenticated
  using (bucket_id = 'alert-images' and (storage.foldername(name))[1] = auth.uid()::text);

-- Eliminar la propia cuenta (borra en cascada alertas, votos, token y perfil).
create or replace function public.delete_own_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or (auth.jwt() ->> 'is_anonymous')::boolean is not false then
    raise exception 'Solo una cuenta registrada puede eliminarse';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- ───────────── Reputación del informante ─────────────
-- Por alias (único). Cuenta validaciones de cuentas registradas y distintas entre sí, nunca las del
-- propio autor; cada alerta oculta por moderación resta 2. Solo cuentas registradas (tienen alias).
-- Niveles: nuevo (<5), confiable (>=5), referente (>=20). La app no muestra 'nuevo'.
create or replace view public.author_reputation as
select
  lower(trim(p.alias))                       as alias_key,
  p.alias                                    as alias,
  coalesce(v.validators, 0)::int             as validators,
  coalesce(h.hidden, 0)::int                 as hidden,
  greatest(coalesce(v.validators, 0) - 2 * coalesce(h.hidden, 0), 0)::int as score,
  case
    when greatest(coalesce(v.validators, 0) - 2 * coalesce(h.hidden, 0), 0) >= 20 then 'referente'
    when greatest(coalesce(v.validators, 0) - 2 * coalesce(h.hidden, 0), 0) >= 5  then 'confiable'
    else 'nuevo'
  end                                        as level
from public.profiles p
join auth.users u on u.id = p.user_id and u.is_anonymous is false
left join lateral (
  select count(distinct va.user_id) as validators
  from public.alerts a
  join public.validations va on va.alert_id = a.id and va.user_id <> a.user_id
  join auth.users vu on vu.id = va.user_id and vu.is_anonymous is false
  where a.user_id = p.user_id
) v on true
left join lateral (
  select count(*) as hidden
  from public.alerts a
  where a.user_id = p.user_id
    and (
      (select count(*) from public.reports r where r.alert_id = a.id and r.kind = 'ofensivo') >= 2
      or (
        (select count(*) from public.reports r where r.alert_id = a.id and r.kind in ('falsa','spam')) >= 3
        and (select count(*) from public.reports r where r.alert_id = a.id and r.kind in ('falsa','spam'))
          > (select count(*) from public.validations x where x.alert_id = a.id)
      )
    )
) h on true
where p.alias is not null;

revoke all on public.author_reputation from anon, authenticated;
grant select on public.author_reputation to authenticated;
