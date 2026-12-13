-- PLUMPSGLAS: Spiel im Katalog (Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('plumpsglas', 'Plumpsglas', 'plumpsglas', 'plumpsglas.', '{raetsel,geschick,kinder}', false, null, true)
on conflict (slug) do update set name = excluded.name, categories = excluded.categories, listed = true;
