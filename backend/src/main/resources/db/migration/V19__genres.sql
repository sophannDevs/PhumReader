-- The eight genres of the website (src/data/types.ts genreSchema, design/demo-data.json). Production
-- gets them from here; the demo seed (seed/DemoSeeder) inserts the same rows and does nothing when
-- they exist. Ids are explicit and the table has no sequence, so nothing needs resetting. Khmer genre
-- names live in the frontend messages, not here.
insert into genres (id, slug, name, position) values
    (1, 'drama', 'Drama', 1),
    (2, 'fantasy', 'Fantasy', 2),
    (3, 'comedy', 'Comedy', 3),
    (4, 'action', 'Action', 4),
    (5, 'slice-of-life', 'Slice of life', 5),
    (6, 'romance', 'Romance', 6),
    (7, 'superhero', 'Superhero', 7),
    (8, 'sci-fi', 'Sci-fi', 8)
on conflict do nothing;
