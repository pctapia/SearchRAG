-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Vector store table (managed by Spring AI)
CREATE TABLE IF NOT EXISTS vector_store (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content     TEXT,
  metadata    JSON,
  embedding   vector(1536)
);

CREATE INDEX IF NOT EXISTS vector_store_embedding_idx
  ON vector_store USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Chat sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT,
  created_at  TIMESTAMP DEFAULT now(),
  updated_at  TIMESTAMP DEFAULT now()
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT NOT NULL,
  sources     JSONB,
  created_at  TIMESTAMP DEFAULT now()
);

-- Document ingestion status
CREATE TABLE IF NOT EXISTS document_status (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('processing', 'indexed', 'failed')),
  chunk_count INT,
  error       TEXT,
  created_at  TIMESTAMP DEFAULT now()
);
