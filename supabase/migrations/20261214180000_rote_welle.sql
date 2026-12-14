-- ROTE WELLE: Spiel im Katalog und geprüfte Tagesrangliste „Tagesverkehr“ (Punkte; bei Gleichstand zählt, wer zuerst da war).
-- Alle bekommen am selben Tag dieselben Autos (Startwert = Datum in Berlin, JJJJMMTT); nach 15 Minuten wird gewertet.
-- Einträge schreibt nur die Prüf-Funktion (Edge Function "rote-welle-lauf" mit service_role), die jede Runde nachspielt.
-- Gleicher Aufbau wie 20261213160000_plumpsglas_tagesglas.sql; private.aufraeumen = Fassung von dort + Rote Welle.

insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('rote-welle', 'Rote Welle', 'rotewelle', 'rotewelle.', '{geschick,rennen}', false, null, true)
on conflict (slug) do update set name = excluded.name, categories = excluded.categories, listed = true;

create table if not exists private.rote_welle_laeufe (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tag date not null,
  punkte integer not null check (punkte between 1 and 100000000),
  autos integer not null check (autos between 0 and 1000000),
  takte integer not null check (takte between 1 and 54000),
  sim_version smallint not null check (sim_version > 0),
  zuege text not null check (char_length(zuege) < 150000),
  created_at timestamptz not null default now()
);
create index if not exists rote_welle_laeufe_tag on private.rote_welle_laeufe (tag, punkte desc, created_at asc);
create index if not exists rote_welle_laeufe_spieler on private.rote_welle_laeufe (user_id, tag, punkte desc);
alter table private.rote_welle_laeufe enable row level security;

create or replace function private.rote_welle_wertung(p_zeitraum text)
returns table (user_id uuid, name text, avatar text, punkte integer, autos integer, platz bigint)
language sql stable security definer set search_path = ''
as $$
  with bester as (
    select distinct on (l.user_id) l.user_id, l.punkte, l.autos, l.created_at
    from private.rote_welle_laeufe l
    where l.sim_version = (select max(sim_version) from private.rote_welle_laeufe)
      and case p_zeitraum
        when 'heute' then l.tag = private.berlin_heute()
        when 'monat' then l.tag >= date_trunc('month', private.berlin_heute())::date
        else true end
    order by l.user_id, l.punkte desc, l.created_at asc
  )
  select b.user_id, p.display_name, p.avatar, b.punkte, b.autos, rank() over (order by b.punkte desc)
  from bester b join public.profiles p on p.user_id = b.user_id
$$;

create or replace function public.rote_welle_rangliste(p_zeitraum text default 'heute', p_anzahl integer default 50)
returns table (platz bigint, name text, avatar text, punkte integer, autos integer, ich boolean)
language plpgsql stable security definer set search_path = ''
as $$
declare lim integer := least(greatest(coalesce(p_anzahl, 50), 1), 100);
begin
  if p_zeitraum is null or p_zeitraum not in ('heute', 'monat', 'gesamt') then raise exception 'zeitraum_unbekannt'; end if;
  return query
    select w.platz, w.name, w.avatar, w.punkte, w.autos, coalesce(w.user_id = (select auth.uid()), false)
    from private.rote_welle_wertung(p_zeitraum) w
    where w.platz <= lim or w.user_id = (select auth.uid())
    order by w.platz, w.name;
end;
$$;

create or replace function public.rote_welle_eintragen(p_user uuid, p_seed integer, p_punkte integer, p_autos integer, p_takte integer, p_version integer, p_zuege text)
returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare tag date;
begin
  if p_user is null or p_seed is null or p_punkte is null or p_punkte < 1 or p_punkte > 100000000 or p_autos is null or p_autos < 0 or p_autos > 1000000
     or p_takte is null or p_takte < 1 or p_takte > 54000 or p_version is null or p_version < 1 or p_zuege is null or char_length(p_zuege) >= 150000 then
    return jsonb_build_object('ok', false, 'grund', 'ungueltig');
  end if;
  begin tag := to_date(p_seed::text, 'YYYYMMDD'); exception when others then return jsonb_build_object('ok', false, 'grund', 'tag'); end;
  if to_char(tag, 'YYYYMMDD')::integer <> p_seed or tag < private.berlin_heute() - 1 or tag > private.berlin_heute() then
    return jsonb_build_object('ok', false, 'grund', 'tag');
  end if;
  if not exists (select 1 from public.profiles where user_id = p_user) then
    return jsonb_build_object('ok', false, 'grund', 'kein_profil');
  end if;
  if not private.rate_ok('rote_welle', p_user::text, interval '1 minute', 10) then
    return jsonb_build_object('ok', false, 'grund', 'zu_oft');
  end if;
  insert into private.rote_welle_laeufe (user_id, tag, punkte, autos, takte, sim_version, zuege) values (p_user, tag, p_punkte, p_autos, p_takte, p_version, p_zuege);
  return jsonb_build_object('ok', true,
    'platz_heute', (select w.platz from private.rote_welle_wertung('heute') w where w.user_id = p_user),
    'spieler_heute', (select count(*) from private.rote_welle_wertung('heute')),
    'platz_monat', (select w.platz from private.rote_welle_wertung('monat') w where w.user_id = p_user));
end;
$$;

revoke all on function private.rote_welle_wertung(text) from public, anon, authenticated;
revoke all on function public.rote_welle_eintragen(uuid, integer, integer, integer, integer, integer, text) from public, anon, authenticated;
grant execute on function public.rote_welle_eintragen(uuid, integer, integer, integer, integer, integer, text) to service_role;
revoke all on function public.rote_welle_rangliste(text, integer) from public;
grant execute on function public.rote_welle_rangliste(text, integer) to anon, authenticated;

-- Aufräumen: bisheriger Inhalt unverändert, Rote Welle ergänzt
create or replace function private.aufraeumen()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  delete from private.rate_limits where window_start < now() - interval '2 days';
  delete from private.stat_seen where day < (now() at time zone 'Europe/Berlin')::date - 2;
  delete from private.stat_daily where day < (now() at time zone 'Europe/Berlin')::date - 400;
  delete from private.bug_reports where status = 'erledigt' and updated_at < now() - interval '180 days';
  delete from private.schraeglage_laeufe l
  where exists (
    select 1 from private.schraeglage_laeufe b
    where b.user_id = l.user_id and b.level = l.level and b.sim_version = l.sim_version
      and date_trunc('month', b.created_at at time zone 'Europe/Berlin') = date_trunc('month', l.created_at at time zone 'Europe/Berlin')
      and (b.ms < l.ms or (b.ms = l.ms and b.id < l.id)));
  delete from private.seitenwechsel_laeufe l
  where exists (
    select 1 from private.seitenwechsel_laeufe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.id < l.id)));
  delete from private.punktlandung_laeufe l
  where exists (
    select 1 from private.punktlandung_laeufe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.id < l.id)));
  delete from private.papierpilot_fluege l
  where exists (
    select 1 from private.papierpilot_fluege b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.cm > l.cm or (b.cm = l.cm and b.ticks < l.ticks) or (b.cm = l.cm and b.ticks = l.ticks and b.id < l.id)));
  delete from private.dartfieber_runden where finished_at is null and issued_at < now() - interval '2 days';
  delete from private.dartfieber_runden l
  where l.finished_at is not null and exists (
    select 1 from private.dartfieber_runden b
    where b.user_id = l.user_id and b.tag = l.tag and b.finished_at is not null
      and (b.punkte > l.punkte or (b.punkte = l.punkte and (b.finished_at < l.finished_at or (b.finished_at = l.finished_at and b.id < l.id)))));
  delete from private.leitungschaos_runden where finished_at is null and issued_at < now() - interval '2 days';
  delete from private.ausfahrt_runden where finished_at is null and issued_at < now() - interval '2 days';
  delete from private.kerkerlauf_laeufe l
  where exists (
    select 1 from private.kerkerlauf_laeufe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.takte < l.takte) or (b.punkte = l.punkte and b.takte = l.takte and b.id < l.id)));
  delete from private.bastion_kaempfe l
  where exists (
    select 1 from private.bastion_kaempfe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.takte < l.takte) or (b.punkte = l.punkte and b.takte = l.takte and b.id < l.id)));
  delete from private.putt_runden l
  where exists (
    select 1 from private.putt_runden b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.schlaege < l.schlaege or (b.schlaege = l.schlaege and b.id < l.id)));
  delete from private.neunmalklug_runden where finished_at is null and issued_at < now() - interval '2 days';
  delete from private.neon_coast_naechte l
  where exists (
    select 1 from private.neon_coast_naechte b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.beute > l.beute or (b.beute = l.beute and b.takte < l.takte) or (b.beute = l.beute and b.takte = l.takte and b.id < l.id)));
  delete from private.plumpsglas_laeufe l
  where exists (
    select 1 from private.plumpsglas_laeufe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.id < l.id)));
  delete from private.rote_welle_laeufe l
  where exists (
    select 1 from private.rote_welle_laeufe b
    where b.user_id = l.user_id and b.tag = l.tag and b.sim_version = l.sim_version
      and (b.punkte > l.punkte or (b.punkte = l.punkte and b.id < l.id)));
end;
$$;
