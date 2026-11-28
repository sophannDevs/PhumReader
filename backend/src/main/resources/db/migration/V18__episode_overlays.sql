-- V21-09 The text layer of a comic episode imported from a webtoon HTML file: bubbles, environment
-- text and sound effects per panel (app.phumreader.series.domain.overlay.EpisodeOverlay as JSON).
-- One row per episode at most; no row means the episode has no overlay. Like chapter_texts.
create table episode_overlays (
    episode_id uuid primary key references episodes (id) on delete cascade,
    data       jsonb not null check (jsonb_typeof(data) = 'object'),
    updated_at timestamptz not null default now()
);

-- Supabase: no direct client access; the API reads and writes it as the table owner.
alter table episode_overlays enable row level security;
