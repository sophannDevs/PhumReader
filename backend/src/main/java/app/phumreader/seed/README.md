# seed

Development seed, not a feature. Loads the website's demo content (`src/data/demo-data.json`) into the database
with the `seed` profile:

    ./gradlew bootRun --args='--spring.profiles.active=dev,seed'

It is safe to repeat. It is never active in production, and no feature code uses it. The eight genres
are not seed-only: migration `V19__genres.sql` inserts them in every database, so the seed's genre step
changes nothing when they exist. The first admin is not seeded either; see `user/service/AdminBootstrap`
and `.env.example`.
