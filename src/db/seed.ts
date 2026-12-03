import type { DbExecutor } from '@/db/sqlite';
import {
  DEMO_USER,
  SEED_DEMO_COLLECTION,
  SEED_PUBLIC_COLLECTIONS,
  SEED_ROLEPLAY_SCENARIOS,
  SEED_SHADOWING_LESSONS,
  type SeedVocabulary,
} from '@/db/seedData';
import { hashPassword, normalizeText, nowIso } from '@/db/utils';

async function insertSeedVocabulary(
  db: DbExecutor,
  ownerId: string,
  collectionId: string,
  vocab: SeedVocabulary,
  position: number,
  now: string,
): Promise<void> {
  await db.execute(
    `INSERT OR IGNORE INTO vocabularies
      (id, owner_id, word, normalized_word, phonetic, audio_url, part_of_speech,
       meaning_vi, meaning_en, synonyms_json, antonyms_json, examples_json,
       source, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, 'IMPORT', ?, ?, NULL)`,
    [
      vocab.id,
      ownerId,
      vocab.word,
      normalizeText(vocab.word),
      vocab.phonetic,
      vocab.partOfSpeech,
      vocab.meaningVi,
      vocab.meaningEn,
      JSON.stringify(vocab.synonyms),
      JSON.stringify(vocab.antonyms),
      JSON.stringify(vocab.examples),
      now,
      now,
    ],
  );

  await db.execute(
    `INSERT OR IGNORE INTO collection_vocabularies
      (id, collection_id, vocabulary_id, position, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [`cv-${collectionId}-${vocab.id}`, collectionId, vocab.id, position, now],
  );
}

export async function seedDatabase(db: DbExecutor): Promise<void> {
  const existing = await db.execute(
    'SELECT COUNT(*) as cnt FROM collections WHERE deleted_at IS NULL',
  );
  const count = Number(existing.rows?.[0]?.cnt ?? 0);
  if (count > 0) {
    return;
  }

  const now = nowIso();

  await db.execute(
    `INSERT OR IGNORE INTO users
      (id, email, password_hash, full_name, avatar_url, role, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, NULL, 'USER', 'ACTIVE', ?, ?)`,
    [
      DEMO_USER.id,
      DEMO_USER.email,
      hashPassword(DEMO_USER.password),
      DEMO_USER.fullName,
      now,
      now,
    ],
  );

  await db.execute(
    `INSERT OR IGNORE INTO user_notification_settings
      (user_id, review_reminders, streak_reminders, roleplay_reminders)
     VALUES (?, 1, 1, 0)`,
    [DEMO_USER.id],
  );

  for (const col of SEED_PUBLIC_COLLECTIONS) {
    await db.execute(
      `INSERT OR IGNORE INTO collections
        (id, owner_id, title, description, visibility, thumbnail_url, featured, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, NULL)`,
      [
        col.id,
        col.ownerId,
        col.title,
        col.description,
        col.visibility,
        col.featured ? 1 : 0,
        now,
        now,
      ],
    );
    for (let i = 0; i < col.words.length; i++) {
      await insertSeedVocabulary(db, col.ownerId, col.id, col.words[i], i, now);
    }
  }

  await db.execute(
    `INSERT OR IGNORE INTO collections
      (id, owner_id, title, description, visibility, thumbnail_url, featured, created_at, updated_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, NULL, 0, ?, ?, NULL)`,
    [
      SEED_DEMO_COLLECTION.id,
      SEED_DEMO_COLLECTION.ownerId,
      SEED_DEMO_COLLECTION.title,
      SEED_DEMO_COLLECTION.description,
      SEED_DEMO_COLLECTION.visibility,
      now,
      now,
    ],
  );

  for (let i = 0; i < SEED_DEMO_COLLECTION.words.length; i++) {
    await insertSeedVocabulary(
      db,
      DEMO_USER.id,
      SEED_DEMO_COLLECTION.id,
      SEED_DEMO_COLLECTION.words[i],
      i,
      now,
    );
  }

  await db.execute(
    `INSERT OR IGNORE INTO collection_review_settings
      (id, collection_id, enabled, email_enabled, scheduler_type, intervals_json,
       reminder_time, timezone, fsrs_desired_retention, fsrs_max_interval_days,
       last_reset_at, created_at, updated_at)
     VALUES (?, ?, 1, 0, 'SM2', '[1,3,7,14,30]', '20:00', 'Asia/Ho_Chi_Minh', 0.9, 365, NULL, ?, ?)`,
    [`crs-${SEED_DEMO_COLLECTION.id}`, SEED_DEMO_COLLECTION.id, now, now],
  );

  for (const sc of SEED_ROLEPLAY_SCENARIOS) {
    await db.execute(
      `INSERT OR IGNORE INTO roleplay_scenarios
        (id, title, description, difficulty, ai_persona, suggested_opener, estimated_turns, tags_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sc.id,
        sc.title,
        sc.description,
        sc.difficulty,
        sc.aiPersona,
        sc.suggestedOpener,
        sc.estimatedTurns,
        JSON.stringify(sc.tags),
        now,
      ],
    );
  }

  for (const lesson of SEED_SHADOWING_LESSONS) {
    await db.execute(
      `INSERT OR IGNORE INTO shadowing_lessons
        (id, title, description, difficulty, reference_audio_url, reference_transcript, duration_seconds, tags_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        lesson.id,
        lesson.title,
        lesson.description,
        lesson.difficulty,
        lesson.referenceAudioUrl,
        lesson.referenceTranscript,
        lesson.durationSeconds,
        JSON.stringify(lesson.tags),
        now,
      ],
    );
  }
}
