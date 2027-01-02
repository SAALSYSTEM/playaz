-- MAU-MAU: Spiel im Katalog (Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
-- Die Tische für Live-Runden liegen bei Cloudflare (Durable Object MauTisch) und brauchen keine Tabelle.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('mau-mau', 'Mau-Mau', 'maumau', 'maumau.', '{brettspiele,kinder}', false, null, true)
on conflict (slug) do update set listed = true, categories = excluded.categories;
