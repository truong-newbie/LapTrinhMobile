export const SCHEMA_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'USER',
    status TEXT NOT NULL DEFAULT 'ACTIVE',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS user_notification_settings (
    user_id TEXT PRIMARY KEY,
    review_reminders INTEGER NOT NULL DEFAULT 1,
    streak_reminders INTEGER NOT NULL DEFAULT 1,
    roleplay_reminders INTEGER NOT NULL DEFAULT 0,
    quiet_hours_start TEXT,
    quiet_hours_end TEXT,
    push_token TEXT
  );`,

  `CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    owner_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    visibility TEXT NOT NULL DEFAULT 'PRIVATE',
    thumbnail_url TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );`,

  `CREATE TABLE IF NOT EXISTS vocabularies (
    id TEXT PRIMARY KEY,
    owner_id TEXT,
    word TEXT NOT NULL,
    normalized_word TEXT NOT NULL,
    phonetic TEXT,
    audio_url TEXT,
    part_of_speech TEXT,
    meaning_vi TEXT NOT NULL,
    meaning_en TEXT,
    synonyms_json TEXT NOT NULL DEFAULT '[]',
    antonyms_json TEXT NOT NULL DEFAULT '[]',
    examples_json TEXT NOT NULL DEFAULT '[]',
    source TEXT NOT NULL DEFAULT 'MANUAL',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );`,

  `CREATE TABLE IF NOT EXISTS collection_vocabularies (
    id TEXT PRIMARY KEY,
    collection_id TEXT NOT NULL,
    vocabulary_id TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    UNIQUE (collection_id, vocabulary_id)
  );`,

  `CREATE TABLE IF NOT EXISTS collection_review_settings (
    id TEXT PRIMARY KEY,
    collection_id TEXT UNIQUE NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    email_enabled INTEGER NOT NULL DEFAULT 0,
    scheduler_type TEXT NOT NULL DEFAULT 'SM2',
    intervals_json TEXT NOT NULL DEFAULT '[1,3,7,14,30]',
    reminder_time TEXT,
    timezone TEXT,
    fsrs_desired_retention REAL,
    fsrs_max_interval_days INTEGER,
    last_reset_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS learning_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    vocabulary_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NEW',
    repetition_count INTEGER NOT NULL DEFAULT 0,
    ease_factor REAL NOT NULL DEFAULT 2.5,
    last_interval_days INTEGER NOT NULL DEFAULT 0,
    lapse_count INTEGER NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    due_at TEXT,
    last_reviewed_at TEXT,
    UNIQUE (user_id, vocabulary_id)
  );`,

  `CREATE TABLE IF NOT EXISTS review_history (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    vocabulary_id TEXT NOT NULL,
    result TEXT NOT NULL,
    reviewed_at TEXT NOT NULL,
    next_due_at TEXT NOT NULL,
    elapsed_ms INTEGER NOT NULL DEFAULT 0
  );`,

  `CREATE TABLE IF NOT EXISTS quiz_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    collection_id TEXT,
    source TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_answers INTEGER NOT NULL DEFAULT 0,
    completed_questions INTEGER NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS quiz_questions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    vocabulary_id TEXT NOT NULL,
    question_type TEXT NOT NULL,
    prompt TEXT NOT NULL,
    prompt_hint TEXT,
    options_json TEXT NOT NULL,
    correct_option_id TEXT NOT NULL,
    selected_option_id TEXT,
    is_correct INTEGER,
    position INTEGER NOT NULL DEFAULT 0
  );`,

  `CREATE TABLE IF NOT EXISTS typing_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    collection_id TEXT,
    source TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    total_prompts INTEGER NOT NULL DEFAULT 0,
    correct_answers INTEGER NOT NULL DEFAULT 0,
    completed_prompts INTEGER NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS typing_questions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    vocabulary_id TEXT NOT NULL,
    expected TEXT NOT NULL,
    audio_url TEXT,
    hint TEXT,
    meaning TEXT,
    typed TEXT,
    is_correct INTEGER,
    similarity REAL,
    position INTEGER NOT NULL DEFAULT 0
  );`,

  `CREATE TABLE IF NOT EXISTS roleplay_scenarios (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    ai_persona TEXT NOT NULL,
    suggested_opener TEXT,
    estimated_turns INTEGER NOT NULL DEFAULT 5,
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS roleplay_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    scenario_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    started_at TEXT NOT NULL,
    last_activity_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS roleplay_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    text TEXT NOT NULL,
    correction TEXT,
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS shadowing_lessons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    difficulty TEXT NOT NULL,
    reference_audio_url TEXT NOT NULL,
    reference_transcript TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 15,
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS shadowing_attempts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    score INTEGER NOT NULL,
    pronunciation INTEGER NOT NULL,
    fluency INTEGER NOT NULL,
    completeness INTEGER NOT NULL,
    transcription TEXT NOT NULL,
    feedback TEXT NOT NULL,
    created_at TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS ai_quota (
    user_id TEXT NOT NULL,
    quota_date TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    daily_limit INTEGER NOT NULL DEFAULT 100,
    PRIMARY KEY (user_id, quota_date)
  );`,
];
