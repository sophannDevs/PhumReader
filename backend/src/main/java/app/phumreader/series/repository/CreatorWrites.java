package app.phumreader.series.repository;

import app.phumreader.series.domain.AgeRating;
import app.phumreader.series.domain.SeriesStatus;
import app.phumreader.series.domain.SeriesType;
import java.time.DayOfWeek;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** What creators write: series, episodes, panels and chapter text (plan P3-14). */
@Repository
public class CreatorWrites {

    /**
     * Values of a series row that the creator controls.
     *
     * @param genreId the main genre
     * @param secondGenreId an optional second genre, never the main one
     * @param updateDays in week order, each day once
     * @param releaseHour 0-23 in Asia/Phnom_Penh
     * @param fastPass the series' Fast Pass switch (defaults for new episodes)
     * @param fastPassAhead 1-5
     * @param breakMessage only while the status is HIATUS
     */
    public record SeriesValues(
            String title,
            String summary,
            short genreId,
            @Nullable Short secondGenreId,
            List<String> languages,
            AgeRating ageRating,
            SeriesStatus status,
            List<DayOfWeek> updateDays,
            @Nullable Integer releaseHour,
            boolean fastPass,
            int fastPassAhead,
            boolean commentsEnabled,
            @Nullable String breakMessage,
            @Nullable String coverUrl,
            @Nullable String bannerUrl,
            List<String> tags) {}

    /** An episode as stored. */
    public record EpisodeRow(
            UUID id,
            UUID seriesId,
            int number,
            String title,
            String status,
            @Nullable Instant publishedAt,
            @Nullable Instant freeAt,
            @Nullable Integer priceCoins,
            @Nullable Integer fastPassDays,
            @Nullable String thumbnailUrl,
            @Nullable String creatorNote,
            boolean commentsEnabled,
            @Nullable Instant hiddenAt,
            long views,
            long likes) {}

    /** A panel in reading order. */
    public record PanelRow(
            @Nullable UUID uploadId, String url, int width, int height, String alt) {}

    /** The stored chapter text. */
    public record ChapterRow(String blocksJson, int wordCount) {}

    /** Values of an episode row that the creator controls. */
    public record EpisodeValues(
            String title,
            String status,
            @Nullable Instant publishedAt,
            @Nullable Instant freeAt,
            @Nullable Integer priceCoins,
            @Nullable Integer fastPassDays,
            @Nullable String thumbnailUrl,
            @Nullable String creatorNote,
            boolean commentsEnabled) {}

    private static final String EPISODE =
            "select id, series_id, number, title, status, published_at, free_at, price_coins,"
                    + " fast_pass_days, thumbnail_url, creator_note, comments_enabled, hidden_at,"
                    + " view_count, like_count from episodes ";

    private final JdbcClient jdbc;

    public CreatorWrites(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    // ---------- series ----------

    public boolean slugTaken(String slug) {
        return jdbc.sql("select exists (select 1 from series where slug = :s)")
                .param("s", slug)
                .query(Boolean.class)
                .single();
    }

    public Optional<Short> genreId(String slug) {
        return jdbc.sql("select id from genres where slug = :s")
                .param("s", slug)
                .query(Short.class)
                .optional();
    }

    public void insertSeries(UUID id, UUID creator, String slug, SeriesType type, SeriesValues v) {
        jdbc.sql(
                        """
                        insert into series (id, slug, creator_id, type, title, summary, genre_id,
                                            second_genre_id, languages, age_rating, status,
                                            update_days, release_hour, fast_pass, fast_pass_ahead,
                                            comments_enabled, break_message, cover_url, banner_url)
                        values (:id, :slug, :creator, :type, :title, :summary, :genre, :genre2,
                                :languages, :age, :status, :days, :hour, :fastPass, :ahead,
                                :comments, :breakMessage, :cover, :banner)
                        """)
                .param("id", id)
                .param("slug", slug)
                .param("creator", creator)
                .param("type", type.name())
                .params(seriesParams(v))
                .update();
        replaceTags(id, v.tags());
    }

    public void updateSeries(UUID id, SeriesValues v) {
        jdbc.sql(
                        """
                        update series set title = :title, summary = :summary, genre_id = :genre,
                               second_genre_id = :genre2, languages = :languages, age_rating = :age,
                               status = :status, update_days = :days, release_hour = :hour,
                               fast_pass = :fastPass, fast_pass_ahead = :ahead,
                               comments_enabled = :comments, break_message = :breakMessage,
                               cover_url = :cover, banner_url = :banner, updated_at = now()
                        where id = :id
                        """)
                .param("id", id)
                .params(seriesParams(v))
                .update();
        replaceTags(id, v.tags());
    }

    private static java.util.Map<String, Object> seriesParams(SeriesValues v) {
        java.util.Map<String, Object> m = new java.util.HashMap<>();
        m.put("title", v.title());
        m.put("summary", v.summary());
        m.put("genre", v.genreId());
        m.put("genre2", v.secondGenreId());
        m.put("languages", v.languages().toArray(String[]::new));
        m.put("age", v.ageRating().name());
        m.put("status", v.status().name());
        m.put("days", v.updateDays().stream().map(DayOfWeek::name).toArray(String[]::new));
        m.put("hour", v.releaseHour());
        m.put("fastPass", v.fastPass());
        m.put("ahead", v.fastPassAhead());
        m.put("comments", v.commentsEnabled());
        m.put("breakMessage", v.breakMessage());
        m.put("cover", v.coverUrl());
        m.put("banner", v.bannerUrl());
        return m;
    }

    private void replaceTags(UUID id, List<String> tags) {
        jdbc.sql("delete from series_tags where series_id = :id").param("id", id).update();
        for (String tag : tags) {
            jdbc.sql("insert into series_tags (series_id, tag) values (:id, :tag)")
                    .param("id", id)
                    .param("tag", tag)
                    .update();
        }
    }

    /** Goes live (or back to draft); the first time sets the launch date. */
    public void setVisibility(UUID id, String visibility, Instant now) {
        jdbc.sql(
                        "update series set visibility = :v, updated_at = now(), launched_at ="
                                + " case when :v = 'PUBLISHED' then coalesce(launched_at, :now)"
                                + " else launched_at end where id = :id")
                .param("id", id)
                .param("v", visibility)
                .param("now", java.sql.Timestamp.from(now))
                .update();
    }

    /**
     * Locks the series and its episodes (the publish job skips locked episodes) and tells whether
     * any of its episodes was ever published: live, taken down by an admin, hidden by the creator,
     * released by time, or unlocked by anyone.
     */
    public boolean lockAndCheckEverPublished(UUID seriesId, Instant now) {
        jdbc.sql("select id from series where id = :id for update")
                .param("id", seriesId)
                .query(UUID.class)
                .list();
        jdbc.sql("select id from episodes where series_id = :id for update")
                .param("id", seriesId)
                .query(UUID.class)
                .list();
        return jdbc.sql(
                        """
                        select exists (select 1 from episodes e where e.series_id = :id
                                       and (e.status in ('PUBLISHED', 'HIDDEN')
                                            or e.hidden_at is not null or e.published_at <= :now))
                            or exists (select 1 from unlocks u join episodes e on e.id = u.episode_id
                                       where e.series_id = :id)
                            or exists (select 1 from creator_earnings c
                                       join episodes e on e.id = c.episode_id
                                       where e.series_id = :id)
                        """)
                .param("id", seriesId)
                .param("now", java.sql.Timestamp.from(now))
                .query(Boolean.class)
                .single();
    }

    /**
     * Removes a series for good with its episodes, tags, reviews, subscriptions and comments (they
     * cascade).
     */
    public void deleteSeries(UUID id) {
        jdbc.sql("delete from series where id = :id").param("id", id).update();
    }

    // ---------- review (V21-01) ----------

    /**
     * Moves the series from {@code from} to {@code to}; {@code false} when it was no longer in
     * {@code from} (another request changed it first).
     */
    public boolean moveSeries(UUID id, String from, String to) {
        return jdbc.sql(
                                "update series set visibility = :to, updated_at = now()"
                                        + " where id = :id and visibility = :from")
                        .param("id", id)
                        .param("from", from)
                        .param("to", to)
                        .update()
                == 1;
    }

    /** Opens a new submission for review. */
    public void insertReview(UUID seriesId, Instant submittedAt) {
        jdbc.sql("insert into series_reviews (series_id, submitted_at) values (:id, :at)")
                .param("id", seriesId)
                .param("at", java.sql.Timestamp.from(submittedAt))
                .update();
    }

    /**
     * Marks a requested change of a review fixed (an item fixed before keeps its time).
     *
     * @return {@code false} when the review did not ask for this item
     */
    public boolean markFixed(long reviewId, String item, Instant at) {
        return jdbc.sql(
                                "update series_review_items set fixed_at = coalesce(fixed_at, :at)"
                                        + " where review_id = :review and item = :item")
                        .param("review", reviewId)
                        .param("item", item)
                        .param("at", java.sql.Timestamp.from(at))
                        .update()
                == 1;
    }

    /**
     * Marks a requested change of a review not fixed again.
     *
     * @return {@code false} when the review did not ask for this item
     */
    public boolean markNotFixed(long reviewId, String item) {
        return jdbc.sql(
                                "update series_review_items set fixed_at = null"
                                        + " where review_id = :review and item = :item")
                        .param("review", reviewId)
                        .param("item", item)
                        .update()
                == 1;
    }

    // ---------- episodes ----------

    public int nextNumber(UUID seriesId) {
        return jdbc.sql("select coalesce(max(number), 0) + 1 from episodes where series_id = :id")
                .param("id", seriesId)
                .query(Integer.class)
                .single();
    }

    public Optional<EpisodeRow> episode(UUID seriesId, int number) {
        return jdbc.sql(EPISODE + "where series_id = :id and number = :n")
                .param("id", seriesId)
                .param("n", number)
                .query(CreatorWrites::episodeRow)
                .optional();
    }

    public List<EpisodeRow> episodes(UUID seriesId) {
        return jdbc.sql(EPISODE + "where series_id = :id order by number desc")
                .param("id", seriesId)
                .query(CreatorWrites::episodeRow)
                .list();
    }

    private static EpisodeRow episodeRow(java.sql.ResultSet rs, int n)
            throws java.sql.SQLException {
        java.time.OffsetDateTime published =
                rs.getObject("published_at", java.time.OffsetDateTime.class);
        java.time.OffsetDateTime free = rs.getObject("free_at", java.time.OffsetDateTime.class);
        java.time.OffsetDateTime hidden = rs.getObject("hidden_at", java.time.OffsetDateTime.class);
        return new EpisodeRow(
                rs.getObject("id", UUID.class),
                rs.getObject("series_id", UUID.class),
                rs.getInt("number"),
                rs.getString("title"),
                rs.getString("status"),
                published == null ? null : published.toInstant(),
                free == null ? null : free.toInstant(),
                (Integer) rs.getObject("price_coins"),
                (Integer) rs.getObject("fast_pass_days"),
                rs.getString("thumbnail_url"),
                rs.getString("creator_note"),
                rs.getBoolean("comments_enabled"),
                hidden == null ? null : hidden.toInstant(),
                rs.getLong("view_count"),
                rs.getLong("like_count"));
    }

    public void insertEpisode(UUID id, UUID seriesId, int number, EpisodeValues v) {
        jdbc.sql(
                        """
                        insert into episodes (id, series_id, number, title, status, published_at,
                               free_at, price_coins, fast_pass_days, thumbnail_url, creator_note,
                               comments_enabled)
                        values (:id, :series, :number, :title, :status, :published, :free, :price,
                                :days, :thumb, :note, :comments)
                        """)
                .param("id", id)
                .param("series", seriesId)
                .param("number", number)
                .params(episodeParams(v))
                .update();
    }

    public void updateEpisode(UUID id, EpisodeValues v) {
        jdbc.sql(
                        """
                        update episodes set title = :title, status = :status,
                               published_at = :published, free_at = :free, price_coins = :price,
                               fast_pass_days = :days, thumbnail_url = :thumb,
                               creator_note = :note, comments_enabled = :comments,
                               updated_at = now()
                        where id = :id
                        """)
                .param("id", id)
                .params(episodeParams(v))
                .update();
    }

    private static java.util.Map<String, Object> episodeParams(EpisodeValues v) {
        java.util.Map<String, Object> m = new java.util.HashMap<>();
        m.put("title", v.title());
        m.put("status", v.status());
        m.put(
                "published",
                v.publishedAt() == null ? null : java.sql.Timestamp.from(v.publishedAt()));
        m.put("free", v.freeAt() == null ? null : java.sql.Timestamp.from(v.freeAt()));
        m.put("price", v.priceCoins());
        m.put("days", v.fastPassDays());
        m.put("thumb", v.thumbnailUrl());
        m.put("note", v.creatorNote());
        m.put("comments", v.commentsEnabled());
        return m;
    }

    public void deleteEpisode(UUID id) {
        jdbc.sql("delete from episodes where id = :id").param("id", id).update();
    }

    /** The creator hides a live episode from readers; hiding it again keeps the first time. */
    public void hideEpisode(UUID id, Instant at) {
        jdbc.sql(
                        "update episodes set hidden_at = coalesce(hidden_at, :at), updated_at = now()"
                                + " where id = :id")
                .param("id", id)
                .param("at", java.sql.Timestamp.from(at))
                .update();
    }

    /** Readers see the episode again. */
    public void showEpisode(UUID id) {
        jdbc.sql("update episodes set hidden_at = null, updated_at = now() where id = :id")
                .param("id", id)
                .update();
    }

    // ---------- panels and chapter text ----------

    public List<PanelRow> panels(UUID episodeId) {
        return jdbc.sql(
                        "select upload_id, storage_key, width, height, alt from episode_images"
                                + " where episode_id = :id order by position")
                .param("id", episodeId)
                .query((rs, n) ->
                        new PanelRow(
                                rs.getObject("upload_id", UUID.class),
                                rs.getString("storage_key"),
                                rs.getInt("width"),
                                rs.getInt("height"),
                                rs.getString("alt")))
                .list();
    }

    /** Replaces all panels in two statements; a panel's {@code url} is what readers load. */
    public void replacePanels(UUID episodeId, List<PanelRow> panels) {
        jdbc.sql("delete from episode_images where episode_id = :id")
                .param("id", episodeId)
                .update();
        if (panels.isEmpty()) {
            return;
        }
        int size = panels.size();
        Integer[] positions = new Integer[size];
        String[] urls = new String[size];
        Integer[] widths = new Integer[size];
        Integer[] heights = new Integer[size];
        String[] alts = new String[size];
        UUID[] uploadIds = new UUID[size];
        for (int i = 0; i < size; i++) {
            PanelRow p = panels.get(i);
            positions[i] = i + 1;
            urls[i] = p.url();
            widths[i] = p.width();
            heights[i] = p.height();
            alts[i] = p.alt();
            uploadIds[i] = p.uploadId();
        }
        jdbc.sql(
                        """
                        insert into episode_images (episode_id, position, storage_key, width, height,
                                                    alt, upload_id)
                        select :episode, t.position, t.url, t.width, t.height, t.alt, t.upload
                        from unnest(:positions, :urls, :widths, :heights, :alts, :uploads)
                             as t(position, url, width, height, alt, upload)
                        """)
                .param("episode", episodeId)
                .param("positions", positions)
                .param("urls", urls)
                .param("widths", widths)
                .param("heights", heights)
                .param("alts", alts)
                .param("uploads", uploadIds)
                .update();
    }

    public Optional<ChapterRow> chapter(UUID episodeId) {
        return jdbc.sql(
                        "select blocks::text as blocks, word_count from chapter_texts where episode_id = :id")
                .param("id", episodeId)
                .query((rs, n) -> new ChapterRow(rs.getString("blocks"), rs.getInt("word_count")))
                .optional();
    }

    public void replaceChapter(UUID episodeId, @Nullable String blocksJson, int wordCount) {
        jdbc.sql("delete from chapter_texts where episode_id = :id")
                .param("id", episodeId)
                .update();
        if (blocksJson != null) {
            jdbc.sql(
                            "insert into chapter_texts (episode_id, blocks, word_count) values (:e,"
                                    + " cast(:b as jsonb), :w)")
                    .param("e", episodeId)
                    .param("b", blocksJson)
                    .param("w", wordCount)
                    .update();
        }
    }

    /** The episode's overlay as JSON (V21-09); empty when it has none. */
    public Optional<String> overlay(UUID episodeId) {
        return jdbc.sql("select data::text from episode_overlays where episode_id = :id")
                .param("id", episodeId)
                .query(String.class)
                .optional();
    }

    /** Saves the overlay JSON, or deletes it when {@code json} is null. */
    public void replaceOverlay(UUID episodeId, @Nullable String json) {
        if (json == null) {
            jdbc.sql("delete from episode_overlays where episode_id = :id")
                    .param("id", episodeId)
                    .update();
            return;
        }
        jdbc.sql(
                        """
                        insert into episode_overlays (episode_id, data) values (:e, cast(:d as jsonb))
                        on conflict (episode_id) do update set data = excluded.data, updated_at = now()
                        """)
                .param("e", episodeId)
                .param("d", json)
                .update();
    }

    // ---------- scheduled publishing ----------

    /**
     * Makes every scheduled episode whose time has come live; returns them. Rows are locked with
     * SKIP LOCKED so two instances never publish the same episode.
     */
    public List<Published> publishDue(Instant now) {
        return jdbc.sql(
                        """
                        update episodes set status = 'PUBLISHED', updated_at = now()
                        where id in (select id from episodes
                                     where status = 'SCHEDULED' and published_at <= :now
                                     for update skip locked)
                        returning id, series_id
                        """)
                .param("now", java.sql.Timestamp.from(now))
                .query((rs, n) ->
                        new Published(
                                rs.getObject("id", UUID.class),
                                rs.getObject("series_id", UUID.class)))
                .list();
    }

    /** An episode that just went live. */
    public record Published(UUID episodeId, UUID seriesId) {}
}
