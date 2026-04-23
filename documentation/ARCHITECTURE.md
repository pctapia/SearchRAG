# RAG Document Q&A — Architecture

> Authoritative reference for the current implementation.

---

## 1. Project Overview

| Property | Value |
|---|---|
| **Type** | RAG (Retrieval-Augmented Generation) / Document Q&A |
| **Chat experience** | Multi-turn with memory, document upload, semantic search |
| **Deployment** | Docker Compose (self-hosted) |
| **LLM — local profile** | Ollama (`llama3.2:3b` default) |
| **LLM — prod profile** | Any OpenAI-compatible API (`gpt-4o` default) |
| **Embedding — local** | `nomic-embed-text` via Ollama (768 dims) |
| **Embedding — prod** | `text-embedding-3-small` via OpenAI API (1536 dims) |
| **Vector store** | pgvector (PostgreSQL 16) |
| **Framework** | Spring Boot 3.3.5 + Spring AI 1.0.0 |

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Docker Compose                         │
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │  React SPA   │    │  Spring Boot │    │  PostgreSQL  │  │
│  │  (Vite)      │───▶│  RAG API     │───▶│  + pgvector  │  │
│  │  port 3000   │    │  port 8080   │    │  port 5432   │  │
│  └──────────────┘    └──────┬───────┘    └──────────────┘  │
│         ▲                   │                              │
│         │ nginx proxy        │ local dev only              │
│         │ /api/* → :8080     ▼                             │
│                    ┌──────────────┐                        │
│                    │    Ollama    │                        │
│                    │  port 11434  │                        │
│                    └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
          │
          │ HTTPS (prod only)
    OpenAI-compatible API
```

---

## 3. Repository Structure

```
project-root/
├── backend/
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/searchrag/
│       │   ├── SearchRagApplication.java
│       │   ├── config/
│       │   │   ├── AsyncConfig.java          # @EnableAsync + thread pool
│       │   │   ├── ChatClientConfig.java     # ChatClient + ChatMemory beans
│       │   │   └── WebConfig.java            # CORS
│       │   ├── ingestion/
│       │   │   ├── DocumentIngestionService.java
│       │   │   └── IngestionController.java
│       │   ├── model/
│       │   │   ├── ChatMessage.java
│       │   │   ├── ChatSession.java
│       │   │   └── DocumentStatus.java
│       │   ├── rag/
│       │   │   ├── ChatController.java
│       │   │   └── RagService.java
│       │   ├── repository/
│       │   │   ├── ChatMessageRepository.java
│       │   │   ├── ChatSessionRepository.java
│       │   │   └── DocumentStatusRepository.java
│       │   └── session/
│       │       └── SessionController.java
│       └── resources/
│           ├── application.yml               # shared base config
│           ├── application-local.yml         # Ollama + 768-dim embeddings
│           ├── application-prod.yml          # OpenAI-compatible API
│           └── db/
│               ├── migration/
│               │   └── V1__init.sql          # all profiles
│               └── migration-local/
│                   └── V2__update_embedding_dimensions.sql  # local only
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vite.config.ts
│   ├── package.json
│   └── src/
│       ├── App.tsx
│       ├── components/
│       ├── hooks/
│       ├── store/
│       └── types.ts
├── documentation/
│   ├── ARCHITECTURE.md   # this file
│   ├── RUNNING.md        # how to run the project
│   └── README.md         # project description
├── scripts/
│   └── dev.sh            # full local stack startup script
└── docker-compose.yml
```

---

## 4. Spring Profiles

The application uses two mutually exclusive profiles:

| Profile | AI Provider | Embedding Dims | Activation |
|---|---|---|---|
| `local` | Ollama | 768 | `SPRING_PROFILES_ACTIVE=local` |
| `prod` | OpenAI-compatible API | 1536 | `SPRING_PROFILES_ACTIVE=prod` |

Each profile excludes the other's Spring AI autoconfiguration classes to prevent conflicts.

---

## 5. Backend — Spring Boot

### 5.1 Maven Dependencies

Spring Boot `3.3.5`, Java 21, Spring AI BOM `1.0.0`.

Key Spring AI artifact IDs (1.0.0 naming — different from pre-1.0 snapshots):

```xml
<!-- AI model providers -->
<artifactId>spring-ai-starter-model-openai</artifactId>
<artifactId>spring-ai-starter-model-ollama</artifactId>

<!-- Vector store -->
<artifactId>spring-ai-starter-vector-store-pgvector</artifactId>

<!-- Chat memory (MessageWindowChatMemory) -->
<artifactId>spring-ai-starter-model-chat-memory</artifactId>

<!-- QuestionAnswerAdvisor -->
<artifactId>spring-ai-advisors-vector-store</artifactId>

<!-- Tika document parser (PDF, DOCX, TXT, ...) -->
<artifactId>spring-ai-tika-document-reader</artifactId>
```

### 5.2 Configuration Files

**`application.yml`** — shared base (no AI config here):

```yaml
spring:
  datasource:
    url: ${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/ragdb}
    username: ${SPRING_DATASOURCE_USERNAME:postgres}
    password: ${SPRING_DATASOURCE_PASSWORD:secret}
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  flyway:
    enabled: true
    locations: classpath:db/migration
server:
  port: 8080
```

**`application-local.yml`** — Ollama, 768-dim embeddings:

```yaml
spring:
  autoconfigure:
    exclude:
      - org.springframework.ai.model.openai.autoconfigure.OpenAiChatAutoConfiguration
      - org.springframework.ai.model.openai.autoconfigure.OpenAiEmbeddingAutoConfiguration
      - org.springframework.ai.model.openai.autoconfigure.OpenAiImageAutoConfiguration
      - org.springframework.ai.model.openai.autoconfigure.OpenAiAudioSpeechAutoConfiguration
      - org.springframework.ai.model.openai.autoconfigure.OpenAiAudioTranscriptionAutoConfiguration
      - org.springframework.ai.model.openai.autoconfigure.OpenAiModerationAutoConfiguration
  flyway:
    locations: classpath:db/migration,classpath:db/migration-local
  ai:
    ollama:
      base-url: ${SPRING_AI_OLLAMA_BASE_URL:http://localhost:11434}
      chat.options.model: ${OLLAMA_CHAT_MODEL:llama3.2:3b}
      embedding.options.model: ${OLLAMA_EMBEDDING_MODEL:nomic-embed-text}
    vectorstore.pgvector:
      initialize-schema: false
      dimensions: 768
      distance-type: COSINE_DISTANCE
      schema-name: public
      table-name: vector_store
```

**`application-prod.yml`** — OpenAI-compatible API, 1536-dim embeddings:

```yaml
spring:
  autoconfigure:
    exclude:
      - org.springframework.ai.model.ollama.autoconfigure.OllamaChatAutoConfiguration
      - org.springframework.ai.model.ollama.autoconfigure.OllamaEmbeddingAutoConfiguration
  ai:
    openai:
      api-key: ${OPENAI_API_KEY}
      base-url: ${OPENAI_BASE_URL:https://api.openai.com}
      embedding.options.model: ${OPENAI_EMBEDDING_MODEL:text-embedding-3-small}
      chat.options.model: ${OPENAI_CHAT_MODEL:gpt-4o}
    vectorstore.pgvector:
      initialize-schema: false
      dimensions: 1536
      distance-type: COSINE_DISTANCE
      schema-name: public
      table-name: vector_store
```

### 5.3 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/documents/ingest` | Upload and index a document (multipart/form-data, field: `file`) |
| `GET` | `/api/documents/{id}/status` | Poll ingestion status (`processing` / `indexed` / `failed`) |
| `GET` | `/api/chat` | SSE stream — ask a question (`?question=...&sessionId=...`) |
| `GET` | `/api/sessions` | List all chat sessions |
| `POST` | `/api/sessions` | Create a new chat session |
| `GET` | `/api/sessions/{id}/history` | Get message history for a session |
| `DELETE` | `/api/sessions/{id}` | Delete a session |
| `GET` | `/api/search` | Debug: raw vector similarity search (`?query=...`) |

### 5.4 Key Spring AI 1.0.0 API Notes

Spring AI 1.0.0 introduced breaking changes from earlier milestones:

| Component | Pre-1.0 | 1.0.0 |
|---|---|---|
| `ChatMemory` | `InMemoryChatMemory` | `MessageWindowChatMemory.builder().chatMemoryRepository(new InMemoryChatMemoryRepository()).maxMessages(10).build()` |
| `QuestionAnswerAdvisor` | `org.springframework.ai.chat.client.advisor` | `org.springframework.ai.chat.client.advisor.vectorstore` |
| `MessageChatMemoryAdvisor` | constructor `(memory, id, n)` | `MessageChatMemoryAdvisor.builder(memory).conversationId(id).build()` |
| OpenAI starter | `spring-ai-openai-spring-boot-starter` | `spring-ai-starter-model-openai` |
| Ollama starter | `spring-ai-ollama-spring-boot-starter` | `spring-ai-starter-model-ollama` |
| pgvector starter | `spring-ai-pgvector-store-spring-boot-starter` | `spring-ai-starter-vector-store-pgvector` |

**`ChatClientConfig.java`:**

```java
@Bean
public ChatMemory chatMemory() {
    return MessageWindowChatMemory.builder()
        .chatMemoryRepository(new InMemoryChatMemoryRepository())
        .maxMessages(10)
        .build();
}

@Bean
public ChatClient chatClient(ChatClient.Builder builder) {
    return builder.defaultSystem("You are a helpful AI assistant...").build();
}
```

**`RagService.java`:**

```java
return chatClient.prompt()
    .advisors(new QuestionAnswerAdvisor(vectorStore))
    .advisors(MessageChatMemoryAdvisor.builder(chatMemory).conversationId(sessionId).build())
    .user(question)
    .stream()
    .content();
```

### 5.5 Document Ingestion

```java
@Async
public void ingest(byte[] fileBytes, String filename, UUID documentId) {
    ByteArrayResource resource = new ByteArrayResource(fileBytes) {
        @Override public String getFilename() { return filename; }
    };
    List<Document> docs = new TikaDocumentReader(resource).get();
    List<Document> chunks = splitter.apply(docs);  // 512 tokens, 51 overlap
    vectorStore.add(chunks);
}
```

> **Important:** The controller reads `file.getBytes()` before the `@Async` call. Spring disposes of the multipart temp file when the request thread exits, so bytes must be captured synchronously first.

### 5.6 RAG Design Parameters

| Parameter | Value | Rationale |
|---|---|---|
| Chunk size | 512 tokens | Balances context richness vs retrieval noise |
| Chunk overlap | 51 tokens (~10%) | Prevents context loss at boundaries |
| Top-K retrieval | 4 chunks | Enough context, stays within prompt limits |
| Similarity metric | Cosine distance | Standard for semantic text similarity |
| Memory window | 10 messages | Keeps conversation context manageable |
| Vector index | HNSW (m=16, ef=64) | Works correctly at any table size; IVFFlat breaks with few rows |

---

## 6. Database Schema

All tables are managed by Flyway migrations.

```
db/migration/
  V1__init.sql              ← all profiles: extensions, all tables, HNSW index (1536 dims)
db/migration-local/
  V2__update_embedding_dimensions.sql  ← local only: alter to 768 dims, rebuild index
```

> **Why separate directories?** Flyway scans `classpath:db/migration` recursively. Local migrations must live outside that tree to avoid running in prod. The `local` profile adds `classpath:db/migration-local` as an extra location.

```sql
-- vector_store (Spring AI managed)
CREATE TABLE vector_store (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content   TEXT,
  metadata  JSON,
  embedding vector(1536)   -- 768 in local profile after V2
);
CREATE INDEX vector_store_embedding_idx
  ON vector_store USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- chat_sessions
CREATE TABLE chat_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title      TEXT,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- chat_messages
CREATE TABLE chat_messages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content    TEXT NOT NULL,
  sources    JSONB,
  created_at TIMESTAMP DEFAULT now()
);

-- document_status
CREATE TABLE document_status (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename    TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('processing', 'indexed', 'failed')),
  chunk_count INT,
  error       TEXT,
  created_at  TIMESTAMP DEFAULT now()
);
```

> **HNSW vs IVFFlat:** IVFFlat with `lists=N` requires at least N rows to build effective clusters. With few documents, prepared-statement queries use the index but find nothing (while literal queries fall back to seq scan and work). HNSW has no such minimum and is preferred for general use.

---

## 7. Frontend — React SPA

### 7.1 Tech Stack

| Layer | Choice |
|---|---|
| Framework | React 18 + Vite |
| Language | TypeScript |
| Styling | Tailwind CSS |
| State management | Zustand |
| Streaming | native `fetch` + `ReadableStream` |
| File upload | `react-dropzone` |
| Markdown rendering | `react-markdown` + `rehype-highlight` |

### 7.2 UI Layout

```
┌──────────────────────────────────────────────────────────────┐
│  Sidebar (240px)   │        Chat Window        │  Doc Panel  │
│                    │                           │  (320px)    │
│  📁 Today          │  ┌─────────────────────┐  │             │
│   "Spring AI"      │  │  assistant message  │  │ Drop files  │
│                    │  │  with source chips  │  │ here...     │
│  📁 Yesterday      │  └─────────────────────┘  │             │
│   "Deploy steps"   │                           │ ✅ doc.pdf  │
│                    │  ┌─────────────────────┐  │ ⏳ doc2...  │
│  + New Chat        │  │  user message       │  │             │
│                    │  └─────────────────────┘  │             │
│                    │  [input box]  [send]       │             │
└──────────────────────────────────────────────────────────────┘
```

### 7.3 Streaming (SSE)

Chat responses are streamed via SSE (`text/event-stream`). The frontend reads the `EventSource` token-by-token and appends to the message in real time. The nginx proxy must have `proxy_buffering off` to pass SSE frames through without batching.

---

## 8. Docker Compose

```yaml
services:
  frontend:               # nginx serving the React build, proxies /api/* to app:8080
  app:                    # Spring Boot, profile=local
  postgres:               # pgvector/pg16, health-checked before app starts
  ollama:                 # local LLM server
```

### Key environment variables for the `app` service

| Variable | Default | Description |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `local` | Activates Ollama + 768-dim config |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://postgres:5432/ragdb` | JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | |
| `SPRING_DATASOURCE_PASSWORD` | `secret` | |
| `SPRING_AI_OLLAMA_BASE_URL` | `http://ollama:11434` | |
| `OLLAMA_CHAT_MODEL` | `llama3.2:3b` | Override to use a different Ollama model |
| `OLLAMA_EMBEDDING_MODEL` | `nomic-embed-text` | Must match the stored embedding dims |

### Additional variables for prod profile

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes | API key for OpenAI or compatible provider |
| `OPENAI_BASE_URL` | No | Custom base URL (default: `https://api.openai.com`) |
| `OPENAI_CHAT_MODEL` | No | Override chat model (default: `gpt-4o`) |
| `OPENAI_EMBEDDING_MODEL` | No | Override embedding model (default: `text-embedding-3-small`) |

---

## 9. nginx Configuration

```nginx
server {
  listen 80;

  location / {
    root /usr/share/nginx/html;
    index index.html;
    try_files $uri $uri/ /index.html;
  }

  location /api/ {
    proxy_pass http://app:8080;
    proxy_http_version 1.1;
    proxy_set_header Connection "";    # required for SSE
    proxy_buffering off;               # required for SSE token streaming
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

---

## 10. Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Vector DB | pgvector | Single container for vectors + relational data; no extra infra |
| Vector index | HNSW | Correct results at any table size; IVFFlat fails with few rows |
| Streaming protocol | SSE via `Flux<String>` | Native Spring WebFlux + browser `EventSource` |
| Session storage | PostgreSQL | Persistent across restarts; queryable history |
| Chunk size | 512 tokens / 10% overlap | Best balance for RAG retrieval quality |
| Top-K | 4 chunks | Enough context without exceeding prompt limits |
| Local LLM | Ollama (`local` profile) | Free local dev; switch to prod profile for OpenAI |
| Reverse proxy | nginx | Eliminates CORS, controls SSE buffering |
| Async ingestion | `@Async` + `byte[]` | File bytes read before request thread exits; avoids temp file race |
| Flyway locations | separate directories | Recursive scan would apply local migrations in prod |
