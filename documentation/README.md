# SearchRAG — Document Q&A with RAG

A self-hosted, privacy-friendly knowledge assistant that grounds AI responses in your own documents using Retrieval-Augmented Generation (RAG).

## What it does

- Upload documents (PDF, DOCX, TXT) and index them into a vector database
- Ask questions in a chat UI and receive answers backed by the relevant document chunks
- Multi-turn conversation with memory (last 10 messages per session)
- SSE streaming responses — tokens appear as the model generates them
- Multiple chat sessions, each with persistent message history

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Spring Boot 3.3.5 + Spring AI 1.0.0 |
| Vector store | pgvector (PostgreSQL 16) |
| LLM — local dev | Ollama (`llama3.2:3b`) |
| LLM — prod | Any OpenAI-compatible API |
| Embeddings — local | `nomic-embed-text` via Ollama (768 dims) |
| Embeddings — prod | `text-embedding-3-small` via OpenAI (1536 dims) |
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Document parsing | Apache Tika (PDF, DOCX, TXT, and more) |

## Quick start

See [RUNNING.md](RUNNING.md) for full instructions.

```bash
# Local dev (Ollama + Docker for Postgres)
./scripts/dev.sh

# Full Docker Compose stack
docker compose up --build
```

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full design reference.
