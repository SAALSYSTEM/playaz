-- RIFFBANDE: Spiel im Katalog (Spielstatistik, Cloud-Spielstände, Favoriten, Kategorien). Keine Rangliste, keine Edge Function.
-- Zählregeln der Statistik bleiben gleich; Riffbande kommt nur als weiteres Spiel dazu.
insert into public.games (slug, name, save_id, save_prefix, categories, hot, hot_rank, listed, added_on)
values ('riffbande', 'Riffbande', 'riffbande', 'riffbande.', '{raetsel,kinder}', false, null, true, date '2026-12-20')
on conflict (slug) do update set listed = true, categories = excluded.categories;
