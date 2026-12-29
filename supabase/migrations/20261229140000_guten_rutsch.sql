-- GUTEN RUTSCH!: Spiel im Katalog (Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed)
values ('guten-rutsch', 'Guten Rutsch!', 'gutenrutsch', 'gutenrutsch.', '{geschick,kinder}', false, null, true)
on conflict (slug) do update set listed = true, categories = excluded.categories;
