# Running the Project

Two ways to run the full stack:

| Mode | When to use |
|---|---|
| **Local dev** (`dev.sh`) | Active development — hot reload for frontend, fast backend restarts |
| **Docker Compose** | Integration testing or demo — mirrors production layout |

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Java | 21 | [Eclipse Temurin](https://adoptium.net) recommended |
| Maven | 3.9+ | Or use the `./mvnw` wrapper in `backend/` |
| Node.js | 20+ | |
| npm | 10+ | Bundled with Node 20 |
| Docker | 24+ | With Compose v2 (`docker compose`) |
| Ollama | latest | [ollama.com](https://ollama.com) — required for local dev mode |

---

## Option 1 — Local Dev (recommended for development)

Postgres and Ollama run in Docker; the backend and frontend run natively for fast iteration.

### One-command startup

```bash
./scripts/dev.sh
```

The script handles everything below automatically. Read on if you want to run steps manually.

---

### Manual steps

#### 1. Start PostgreSQL

```bash
docker run -d \
  --name searchrag-postgres \
  -e POSTGRES_DB=ragdb \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=secret \
  -p 5432:5432 \
  pgvector/pgvector:pg16
```

#### 2. Pull Ollama models

```bash
ollama pull llama3.2:3b
ollama pull nomic-embed-text
```

> Ollama must be running (`ollama serve` or the desktop app). Models are pulled once and cached locally.

#### 3. Build the backend

```bash
cd backend
mvn package -DskipTests
```

#### 4. Start the backend

```bash
java -jar target/search-rag-0.0.1-SNAPSHOT.jar \
  --spring.profiles.active=local
```

The API is available at `http://localhost:8080`. Flyway runs migrations automatically on startup.

#### 5. Start the frontend

```bash
cd frontend
npm install          # first time only
npm run dev
```

The UI is available at `http://localhost:5173`. API calls are proxied to `:8080` via Vite's dev proxy.

---

### Environment variables (local dev)

All have sensible defaults when running locally. Override as needed:

| Variable | Default | Description |
|---|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://localhost:5432/ragdb` | |
| `SPRING_DATASOURCE_USERNAME` | `postgres` | |
| `SPRING_DATASOURCE_PASSWORD` | `secret` | |
| `SPRING_AI_OLLAMA_BASE_URL` | `http://localhost:11434` | |
| `OLLAMA_CHAT_MODEL` | `llama3.2:3b` | Any model available in your Ollama instance |
| `OLLAMA_EMBEDDING_MODEL` | `nomic-embed-text` | Must match the vector dimensions in the DB |

---

## Option 2 — Docker Compose (full stack)

Builds and runs all services in containers: frontend (nginx), backend (Spring Boot), Postgres, and Ollama.

> **Note:** On first run, Ollama must pull models inside the container. This happens automatically but adds startup time.

### Start all services

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Postgres: `localhost:5432`
- Ollama: `http://localhost:11434`

### Pull Ollama models inside Docker (first run)

After the containers are up, pull the required models into the Ollama container:

```bash
docker compose exec ollama ollama pull llama3.2:3b
docker compose exec ollama ollama pull nomic-embed-text
```

The models are stored in the `ollama_data` Docker volume and persist across restarts.

### Useful Compose commands

```bash
# Start in background
docker compose up -d --build

# View logs for a specific service
docker compose logs -f app
docker compose logs -f frontend

# Stop everything (keeps volumes)
docker compose down

# Stop and delete all data (fresh start)
docker compose down -v

# Rebuild one service without restarting others
docker compose up --build app
```

### Override models via environment

```bash
OLLAMA_CHAT_MODEL=llama3.1:8b docker compose up -d
```

---

## Using the application

### Upload a document

```bash
curl -X POST http://localhost:8080/api/documents/ingest \
  -F "file=@/path/to/your/document.pdf"
```

Response:
```json
{ "id": "...", "filename": "document.pdf", "status": "processing" }
```

### Poll ingestion status

```bash
curl http://localhost:8080/api/documents/{id}/status
```

Status values: `processing` → `indexed` | `failed`

### Create a chat session

```bash
curl -X POST http://localhost:8080/api/sessions \
  -H "Content-Type: application/json" \
  -d '{}'
```

### Ask a question (SSE stream)

```bash
curl "http://localhost:8080/api/chat?question=What+is+this+document+about?&sessionId={id}"
```

### Debug: raw vector search

```bash
curl "http://localhost:8080/api/search?query=your+search+terms"
```

Returns the top-4 matching chunks with metadata and cosine distance scores.

---

## Switching to a prod (OpenAI-compatible) provider

1. Set `SPRING_PROFILES_ACTIVE=prod`
2. Provide the required environment variables:

```bash
export SPRING_PROFILES_ACTIVE=prod
export OPENAI_API_KEY=sk-...
export OPENAI_BASE_URL=https://api.openai.com   # or your provider's URL
export OPENAI_CHAT_MODEL=gpt-4o
export OPENAI_EMBEDDING_MODEL=text-embedding-3-small
```

3. Run Flyway with only `classpath:db/migration` (the default). The prod schema uses 1536-dim vectors. Do not apply the local `V2` migration in prod.

> **Warning:** Embedding dimensions are baked into the database schema. Do not mix local (768-dim) and prod (1536-dim) embeddings in the same database.

---

## Health check

```bash
curl http://localhost:8080/actuator/health
# {"status":"UP"}
```
