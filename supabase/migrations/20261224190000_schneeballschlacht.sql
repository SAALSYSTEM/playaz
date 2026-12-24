-- SCHNEEBALLSCHLACHT: Spiel im Katalog (Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
-- Die Räume für das Duell Handy gegen Handy liegen bei Cloudflare (Durable Object SchneeRaum) und brauchen keine Tabelle.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('schneeballschlacht', 'Schneeballschlacht', 'schneeballschlacht', 'schneeballschlacht.', '{kinder,action,geschick}', false, null, true)
on conflict (slug) do update set listed = true, categories = excluded.categories;
