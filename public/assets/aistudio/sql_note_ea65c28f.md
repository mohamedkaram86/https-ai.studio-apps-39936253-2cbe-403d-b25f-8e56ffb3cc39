# SQL note

The selected production backend is Firebase Cloud Firestore, which is NoSQL. Therefore `firestore_schema.md` is the canonical schema, and Firestore Rules/Indexes replace SQL DDL and SQL row-level security.

If a future migration to PostgreSQL is chosen, a relational DDL can be authored from the same entities (`users`, `groups`, `group_members`, `khatma_runs`, `part_assignments`, `bookmarks`, `reading_sessions`, `quran_surahs`, `quran_verses`). Do not run SQL against Firestore.
