package app.phumreader.seed;

import static org.assertj.core.api.Assertions.assertThat;

import app.phumreader.support.IntegrationTest;
import java.sql.Connection;
import java.util.List;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.annotation.Transactional;

/**
 * V19__genres.sql: the eight genres come from the migration, the seed never changes them. The
 * empty-database case runs the migrations in a schema of their own (dropped afterwards), so the
 * shared test database keeps its demo content.
 */
@IntegrationTest
class GenresMigrationTest {

    private static final String SCHEMA = "v19_check";
    private static final List<String> GENRES =
            List.of(
                    "1|drama|Drama|1",
                    "2|fantasy|Fantasy|2",
                    "3|comedy|Comedy|3",
                    "4|action|Action|4",
                    "5|slice-of-life|Slice of life|5",
                    "6|romance|Romance|6",
                    "7|superhero|Superhero|7",
                    "8|sci-fi|Sci-fi|8");

    @Autowired DataSource dataSource;
    @Autowired JdbcTemplate jdbc;
    @Autowired DemoSeeder seeder;

    @AfterEach
    void dropTheScratchSchema() {
        jdbc.execute("drop schema if exists " + SCHEMA + " cascade");
    }

    @Test
    void v19FillsAnEmptyDatabaseAndASecondRunInsertsNothing() throws Exception {
        // Every migration before V19, in a schema of its own: no genres yet.
        Flyway.configure()
                .dataSource(dataSource)
                .schemas(SCHEMA)
                .locations("classpath:db/migration")
                .target(MigrationVersion.fromVersion("18"))
                .load()
                .migrate();
        assertThat(genresIn(SCHEMA)).isEmpty();

        Flyway.configure()
                .dataSource(dataSource)
                .schemas(SCHEMA)
                .locations("classpath:db/migration")
                .load()
                .migrate();
        assertThat(genresIn(SCHEMA)).containsExactlyElementsOf(GENRES);
        assertThat(
                        jdbc.queryForObject(
                                "select success from "
                                        + SCHEMA
                                        + ".flyway_schema_history where version = '19'",
                                Boolean.class))
                .isTrue();

        runScriptIn(SCHEMA);
        assertThat(genresIn(SCHEMA)).containsExactlyElementsOf(GENRES);
    }

    @Test
    @Transactional
    void aSeededDatabaseKeepsItsGenresWhenTheScriptRunsAgain() {
        assertThat(seeder.seed().genres()).isEqualTo(8);
        assertThat(genresInPublic()).containsExactlyElementsOf(GENRES);

        // Runs in this test's transaction, so the rows are the seeded ones.
        jdbc.execute(
                (ConnectionCallback<Void>)
                        connection -> {
                            populator().populate(connection);
                            return null;
                        });

        assertThat(genresInPublic()).containsExactlyElementsOf(GENRES);
        assertThat(seeder.seed().genres()).isEqualTo(8);
    }

    private void runScriptIn(String schema) throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            String original = connection.getSchema();
            connection.setSchema(schema);
            try {
                populator().populate(connection);
            } finally {
                connection.setSchema(original);
            }
        }
    }

    private static ResourceDatabasePopulator populator() {
        return new ResourceDatabasePopulator(new ClassPathResource("db/migration/V19__genres.sql"));
    }

    private List<String> genresIn(String schema) {
        return jdbc.query(
                "select id, slug, name, position from " + schema + ".genres order by id",
                (rs, row) ->
                        rs.getInt("id")
                                + "|"
                                + rs.getString("slug")
                                + "|"
                                + rs.getString("name")
                                + "|"
                                + rs.getInt("position"));
    }

    private List<String> genresInPublic() {
        return genresIn("public");
    }
}
