-- Migrate vector_store from 1536 dimensions (OpenAI) to 768 (nomic-embed-text via Ollama)
-- Existing embeddings are dropped since they are incompatible with the new model.

DROP INDEX IF EXISTS vector_store_embedding_idx;

ALTER TABLE vector_store
  ALTER COLUMN embedding TYPE vector(768);

CREATE INDEX vector_store_embedding_idx
  ON vector_store USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
