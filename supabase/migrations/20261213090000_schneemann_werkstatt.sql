-- SCHNEEMANN-WERKSTATT: Spiel im Katalog (Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('schneemann-werkstatt', 'Schneemann-Werkstatt', 'schneemann', 'schneemann.', '{aufbau,kinder}', false, null, true)
on conflict (slug) do update set listed = true, categories = excluded.categories;
