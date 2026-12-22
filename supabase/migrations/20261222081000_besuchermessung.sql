-- BESUCHERMESSUNG (docs/BESUCHERMESSUNG.md). Getrennt von der Spielstatistik und den Spielwetten: fasst keine bestehende Tabelle oder Funktion an.
-- Dauerhaft bleiben nur Summen. Prüfwerte und Zufallswert gelten einen Kalendertag (Europe/Berlin) und werden danach gelöscht.
-- Die Migration allein misst nichts: eingeschaltet wird in public/assets/besuche.js (AN).

-- ---------------------------------------------------------------- nur für den laufenden Tag
create table private.besuch_salz (
  day date primary key,
  salz text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
create table private.besuch_heute (
  day date not null,
  pruefwert text not null,
  quelle text not null,
  aktiv10 boolean not null default false,
  aktiv60 boolean not null default false,
  primary key (day, pruefwert)
);
-- Prüfwert enthält hier zusätzlich das Spiel: Zeilen verschiedener Spiele sind untereinander und mit besuch_heute nicht verknüpft.
create table private.besuch_heute_spiel (
  day date not null,
  pruefwert text not null,
  aktiv10 boolean not null default false,
  aktiv60 boolean not null default false,
  primary key (day, pruefwert)
);

-- ---------------------------------------------------------------- Tagessummen (400 Tage)
-- aufrufe/starts/laeufe*: je Seitenaufruf. besucher/aktiv*: je Prüfwert und Tag höchstens einmal.
create table private.besuch_tag (
  day date primary key,
  aufrufe integer not null default 0,
  starts integer not null default 0,
  laeufe10 integer not null default 0,
  laeufe60 integer not null default 0,
  besucher integer not null default 0,
  aktiv10 integer not null default 0,
  aktiv60 integer not null default 0
);
create table private.besuch_quelle (
  day date not null,
  quelle text not null,
  besucher integer not null default 0,
  aktiv10 integer not null default 0,
  aktiv60 integer not null default 0,
  primary key (day, quelle)
);
create table private.besuch_spiel (
  day date not null,
  spiel text not null,
  aufrufe integer not null default 0,
  starts integer not null default 0,
  laeufe10 integer not null default 0,
  laeufe60 integer not null default 0,
  besucher integer not null default 0,
  aktiv10 integer not null default 0,
  aktiv60 integer not null default 0,
  primary key (day, spiel)
);

create or replace function private.besuch_aufraeumen()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  heute date := (now() at time zone 'Europe/Berlin')::date;
begin
  delete from private.besuch_salz where day < heute;
  delete from private.besuch_heute where day < heute;
  delete from private.besuch_heute_spiel where day < heute;
  delete from private.rate_limits where bucket in ('besuch_10min', 'besuch_neu') and window_start < now() - interval '1 day';
  delete from private.besuch_tag where day < heute - 400;
  delete from private.besuch_quelle where day < heute - 400;
  delete from private.besuch_spiel where day < heute - 400;
end;
$$;

-- p_art: aufruf | start | a10 | a60 · p_seite: Spiel-Kennung oder '' für andere Seiten · p_quelle: grobe Gruppe, nie eine Adresse
create or replace function public.besuch_melden(p_art text, p_seite text, p_quelle text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  heute date := (now() at time zone 'Europe/Berlin')::date;
  spiel text := coalesce(p_seite, '');
  quelle_neu text := p_quelle;
  h json;
  ip text;
  ua text;
  geheim text;
  wert text;
  wert_spiel text;
  sperre text;
  n integer;
  b integer := 0;
  b10 integer := 0;
  b60 integer := 0;
  s integer := 0;
  s10 integer := 0;
  s60 integer := 0;
  quelle_alt text;
begin
  if p_art is null or p_art not in ('aufruf', 'start', 'a10', 'a60') then return jsonb_build_object('ok', false); end if;
  if spiel <> '' and spiel not in ('blitzduell', 'blindgekritzelt', 'kopfgleich')
     and not exists (select 1 from public.games g where g.slug = spiel) then return jsonb_build_object('ok', false); end if;
  if spiel = '' and p_art <> 'aufruf' then return jsonb_build_object('ok', false); end if;
  -- "intern" ohne vorherigen Eintrag (z. B. Netzwechsel) ist eine unbekannte Herkunft
  if quelle_neu is null or quelle_neu not in ('google', 'bing', 'suche', 'ki', 'social', 'einladung', 'andere', 'direkt') then quelle_neu := 'direkt'; end if;

  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  ip := coalesce(nullif(h ->> 'cf-connecting-ip', ''), nullif(trim(split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)), ''));
  ua := left(coalesce(h ->> 'user-agent', ''), 400);
  if ip is null or ua = '' or ua ~* '(bot|crawl|spider|slurp|headless|lighthouse|python|curl|wget)' then return jsonb_build_object('ok', false); end if;

  select z.salz into geheim from private.besuch_salz z where z.day = heute;
  if geheim is null then
    perform private.besuch_aufraeumen();
    insert into private.besuch_salz (day) values (heute) on conflict do nothing;
    select z.salz into geheim from private.besuch_salz z where z.day = heute;
  end if;
  wert := encode(extensions.hmac(ip || '|' || ua, geheim, 'sha256'), 'hex');
  sperre := encode(extensions.hmac('sperre|' || ip, geheim, 'sha256'), 'hex');
  if not private.rate_ok('besuch_10min', sperre, interval '10 minutes', 600) then return jsonb_build_object('ok', false, 'fehler', 'zu_oft'); end if;

  -- Besucher des Tages
  if not exists (select 1 from private.besuch_heute t where t.day = heute and t.pruefwert = wert) then
    if not private.rate_ok('besuch_neu', sperre, interval '1 day', 300) then return jsonb_build_object('ok', false, 'fehler', 'zu_oft'); end if;
    insert into private.besuch_heute (day, pruefwert, quelle) values (heute, wert, quelle_neu) on conflict do nothing;
    get diagnostics b = row_count;
  end if;
  if p_art in ('a10', 'a60') then
    update private.besuch_heute t set aktiv10 = true where t.day = heute and t.pruefwert = wert and not t.aktiv10;
    get diagnostics b10 = row_count;
  end if;
  if p_art = 'a60' then
    update private.besuch_heute t set aktiv60 = true where t.day = heute and t.pruefwert = wert and not t.aktiv60;
    get diagnostics b60 = row_count;
  end if;
  select t.quelle into quelle_alt from private.besuch_heute t where t.day = heute and t.pruefwert = wert;

  insert into private.besuch_tag as d (day, aufrufe, starts, laeufe10, laeufe60, besucher, aktiv10, aktiv60)
  values (heute, (p_art = 'aufruf')::int, (p_art = 'start')::int, (p_art = 'a10')::int, (p_art = 'a60')::int, b, b10, b60)
  on conflict (day) do update set
    aufrufe = d.aufrufe + excluded.aufrufe, starts = d.starts + excluded.starts, laeufe10 = d.laeufe10 + excluded.laeufe10,
    laeufe60 = d.laeufe60 + excluded.laeufe60, besucher = d.besucher + excluded.besucher,
    aktiv10 = d.aktiv10 + excluded.aktiv10, aktiv60 = d.aktiv60 + excluded.aktiv60;
  if b + b10 + b60 > 0 then
    insert into private.besuch_quelle as d (day, quelle, besucher, aktiv10, aktiv60) values (heute, quelle_alt, b, b10, b60)
    on conflict (day, quelle) do update set besucher = d.besucher + excluded.besucher, aktiv10 = d.aktiv10 + excluded.aktiv10, aktiv60 = d.aktiv60 + excluded.aktiv60;
  end if;

  -- dasselbe je Spiel, mit eigenem Prüfwert
  if spiel <> '' then
    wert_spiel := encode(extensions.hmac('spiel|' || spiel || '|' || ip || '|' || ua, geheim, 'sha256'), 'hex');
    insert into private.besuch_heute_spiel (day, pruefwert) values (heute, wert_spiel) on conflict do nothing;
    get diagnostics s = row_count;
    if p_art in ('a10', 'a60') then
      update private.besuch_heute_spiel t set aktiv10 = true where t.day = heute and t.pruefwert = wert_spiel and not t.aktiv10;
      get diagnostics s10 = row_count;
    end if;
    if p_art = 'a60' then
      update private.besuch_heute_spiel t set aktiv60 = true where t.day = heute and t.pruefwert = wert_spiel and not t.aktiv60;
      get diagnostics s60 = row_count;
    end if;
    insert into private.besuch_spiel as d (day, spiel, aufrufe, starts, laeufe10, laeufe60, besucher, aktiv10, aktiv60)
    values (heute, spiel, (p_art = 'aufruf')::int, (p_art = 'start')::int, (p_art = 'a10')::int, (p_art = 'a60')::int, s, s10, s60)
    on conflict on constraint besuch_spiel_pkey do update set
      aufrufe = d.aufrufe + excluded.aufrufe, starts = d.starts + excluded.starts, laeufe10 = d.laeufe10 + excluded.laeufe10,
      laeufe60 = d.laeufe60 + excluded.laeufe60, besucher = d.besucher + excluded.besucher,
      aktiv10 = d.aktiv10 + excluded.aktiv10, aktiv60 = d.aktiv60 + excluded.aktiv60;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- Auswertung: Zeitraum aus p_tage Tagen bis p_bis, dazu der gleich lange Zeitraum davor
create or replace function public.admin_besuche(p_tage integer, p_bis date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  heute date := (now() at time zone 'Europe/Berlin')::date;
  bis date := least(coalesce(p_bis, heute - 1), heute);
  von date;
begin
  perform private.admin_pflicht();
  if p_tage is null or p_tage not in (1, 7, 30) then raise exception 'Zeitraum ungültig'; end if;
  von := bis - (p_tage - 1);
  return jsonb_build_object(
    'von', von, 'bis', bis, 'vor_von', von - p_tage, 'vor_bis', von - 1, 'heute', heute,
    'beginn', (select min(day) from private.besuch_tag),
    'summe', (select to_jsonb(x) from (
      select coalesce(sum(aufrufe), 0) as aufrufe, coalesce(sum(starts), 0) as starts, coalesce(sum(laeufe10), 0) as laeufe10, coalesce(sum(laeufe60), 0) as laeufe60,
        coalesce(sum(besucher), 0) as besucher, coalesce(sum(aktiv10), 0) as aktiv10, coalesce(sum(aktiv60), 0) as aktiv60
      from private.besuch_tag where day between von and bis) x),
    'vorher', (select to_jsonb(x) from (
      select coalesce(sum(aufrufe), 0) as aufrufe, coalesce(sum(starts), 0) as starts, coalesce(sum(laeufe10), 0) as laeufe10, coalesce(sum(laeufe60), 0) as laeufe60,
        coalesce(sum(besucher), 0) as besucher, coalesce(sum(aktiv10), 0) as aktiv10, coalesce(sum(aktiv60), 0) as aktiv60
      from private.besuch_tag where day between von - p_tage and von - 1) x),
    'quellen', coalesce((select jsonb_agg(x order by x.besucher desc, x.quelle) from (
      select q.quelle,
        coalesce(sum(q.besucher) filter (where q.day >= von), 0) as besucher, coalesce(sum(q.aktiv10) filter (where q.day >= von), 0) as aktiv10,
        coalesce(sum(q.aktiv60) filter (where q.day >= von), 0) as aktiv60, coalesce(sum(q.besucher) filter (where q.day < von), 0) as vorher
      from private.besuch_quelle q where q.day between von - p_tage and bis group by q.quelle) x), '[]'::jsonb),
    'spiele', coalesce((select jsonb_agg(x order by x.aktiv10 desc, x.besucher desc, x.spiel) from (
      select p.spiel,
        coalesce(sum(p.aufrufe) filter (where p.day >= von), 0) as aufrufe, coalesce(sum(p.starts) filter (where p.day >= von), 0) as starts,
        coalesce(sum(p.laeufe10) filter (where p.day >= von), 0) as laeufe10, coalesce(sum(p.besucher) filter (where p.day >= von), 0) as besucher,
        coalesce(sum(p.aktiv10) filter (where p.day >= von), 0) as aktiv10, coalesce(sum(p.aktiv60) filter (where p.day >= von), 0) as aktiv60,
        coalesce(sum(p.aktiv10) filter (where p.day < von), 0) as vorher
      from private.besuch_spiel p where p.day between von - p_tage and bis group by p.spiel) x), '[]'::jsonb),
    'tage', coalesce((select jsonb_agg(jsonb_build_object('day', t.day, 'aufrufe', t.aufrufe, 'besucher', t.besucher, 'aktiv10', t.aktiv10, 'aktiv60', t.aktiv60) order by t.day)
      from private.besuch_tag t where t.day between von and bis), '[]'::jsonb));
end;
$$;

revoke all on private.besuch_salz, private.besuch_heute, private.besuch_heute_spiel, private.besuch_tag, private.besuch_quelle, private.besuch_spiel from public, anon, authenticated;
revoke all on function private.besuch_aufraeumen() from public, anon, authenticated;
revoke all on function public.besuch_melden(text, text, text), public.admin_besuche(integer, date) from public, anon, authenticated;
grant execute on function public.besuch_melden(text, text, text) to anon, authenticated;
grant execute on function public.admin_besuche(integer, date) to authenticated;

-- Löschung jede Stunde, auch wenn niemand die Seite besucht. (Die lokale Testdatenbank kennt pg_cron nicht und überspringt den Block.)
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('playsaal-besuch-aufraeumen', '7 * * * *', 'select private.besuch_aufraeumen()');
  end if;
end;
$$;
