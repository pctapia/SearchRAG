#!/usr/bin/env bash
# dev.sh — start the full local development stack
# Usage: ./scripts/dev.sh [--skip-build] [--skip-models]
#
# Services started:
#   - PostgreSQL (pgvector/pg16) via Docker
#   - Ollama (assumed already running as system service or desktop app)
#   - Spring Boot backend  (http://localhost:8080)
#   - Vite frontend dev server  (http://localhost:5173)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

SKIP_BUILD=false
SKIP_MODELS=false

for arg in "$@"; do
  case $arg in
    --skip-build)  SKIP_BUILD=true ;;
    --skip-models) SKIP_MODELS=true ;;
  esac
done

POSTGRES_CONTAINER="searchrag-postgres"
DB_NAME="ragdb"
DB_USER="postgres"
DB_PASSWORD="secret"
DB_PORT="5432"

OLLAMA_CHAT_MODEL="${OLLAMA_CHAT_MODEL:-llama3.2:3b}"
OLLAMA_EMBEDDING_MODEL="${OLLAMA_EMBEDDING_MODEL:-nomic-embed-text}"

BACKEND_PID_FILE="/tmp/searchrag-backend.pid"
FRONTEND_PID_FILE="/tmp/searchrag-frontend.pid"

# ─── cleanup ────────────────────────────────────────────────────────────────

cleanup() {
  echo ""
  echo "Stopping services..."
  if [[ -f "$BACKEND_PID_FILE" ]]; then
    kill "$(cat "$BACKEND_PID_FILE")" 2>/dev/null || true
    rm -f "$BACKEND_PID_FILE"
  fi
  if [[ -f "$FRONTEND_PID_FILE" ]]; then
    kill "$(cat "$FRONTEND_PID_FILE")" 2>/dev/null || true
    rm -f "$FRONTEND_PID_FILE"
  fi
  echo "Done."
}
trap cleanup EXIT INT TERM

# ─── helpers ────────────────────────────────────────────────────────────────

check_command() {
  if ! command -v "$1" &>/dev/null; then
    echo "ERROR: '$1' not found. Please install it and try again."
    exit 1
  fi
}

wait_for_port() {
  local port=$1 label=$2 retries=30
  echo -n "Waiting for $label on port $port"
  while ! nc -z localhost "$port" 2>/dev/null; do
    retries=$((retries - 1))
    if [[ $retries -eq 0 ]]; then
      echo " TIMEOUT"
      echo "ERROR: $label did not start in time."
      exit 1
    fi
    echo -n "."
    sleep 2
  done
  echo " OK"
}

# ─── prerequisites ───────────────────────────────────────────────────────────

echo "==> Checking prerequisites..."
check_command docker
check_command java
check_command mvn
check_command node
check_command npm
check_command ollama

# ─── postgres ───────────────────────────────────────────────────────────────

echo ""
echo "==> Starting PostgreSQL..."
if docker ps --format '{{.Names}}' | grep -q "^${POSTGRES_CONTAINER}$"; then
  echo "    Already running."
elif docker ps -a --format '{{.Names}}' | grep -q "^${POSTGRES_CONTAINER}$"; then
  docker start "$POSTGRES_CONTAINER"
  echo "    Restarted existing container."
else
  docker run -d \
    --name "$POSTGRES_CONTAINER" \
    -e POSTGRES_DB="$DB_NAME" \
    -e POSTGRES_USER="$DB_USER" \
    -e POSTGRES_PASSWORD="$DB_PASSWORD" \
    -p "${DB_PORT}:5432" \
    pgvector/pgvector:pg16 \
    > /dev/null
  echo "    Created new container."
fi
wait_for_port "$DB_PORT" "PostgreSQL"

# ─── ollama models ───────────────────────────────────────────────────────────

if [[ "$SKIP_MODELS" == "false" ]]; then
  echo ""
  echo "==> Ensuring Ollama models are available..."

  if ! curl -sf http://localhost:11434/api/tags &>/dev/null; then
    echo "ERROR: Ollama is not reachable at http://localhost:11434."
    echo "       Start Ollama (desktop app or 'ollama serve') and try again."
    exit 1
  fi

  for model in "$OLLAMA_CHAT_MODEL" "$OLLAMA_EMBEDDING_MODEL"; do
    if ollama list 2>/dev/null | grep -q "^${model}"; then
      echo "    $model — already available."
    else
      echo "    Pulling $model..."
      ollama pull "$model"
    fi
  done
fi

# ─── backend ────────────────────────────────────────────────────────────────

echo ""
if [[ "$SKIP_BUILD" == "false" ]]; then
  echo "==> Building backend..."
  (cd "$BACKEND_DIR" && mvn package -DskipTests -q)
  echo "    Build complete."
fi

echo "==> Starting backend (Spring Boot, profile=local)..."
BACKEND_JAR=$(ls "$BACKEND_DIR"/target/*.jar 2>/dev/null | grep -v sources | head -1)
if [[ -z "$BACKEND_JAR" ]]; then
  echo "ERROR: No JAR found in backend/target/. Run without --skip-build first."
  exit 1
fi

java -jar "$BACKEND_JAR" \
  --spring.profiles.active=local \
  > /tmp/searchrag-backend.log 2>&1 &
echo $! > "$BACKEND_PID_FILE"

wait_for_port 8080 "Spring Boot backend"

# ─── frontend ───────────────────────────────────────────────────────────────

echo ""
echo "==> Installing frontend dependencies (if needed)..."
(cd "$FRONTEND_DIR" && npm install --silent)

echo "==> Starting frontend (Vite dev server)..."
(cd "$FRONTEND_DIR" && npm run dev > /tmp/searchrag-frontend.log 2>&1) &
echo $! > "$FRONTEND_PID_FILE"

wait_for_port 5173 "Vite frontend"

# ─── ready ──────────────────────────────────────────────────────────────────

echo ""
echo "╔══════════════════════════════════════════╗"
echo "║        SearchRAG is running!             ║"
echo "║                                          ║"
echo "║  Frontend:  http://localhost:5173        ║"
echo "║  Backend:   http://localhost:8080        ║"
echo "║  Health:    http://localhost:8080/actuator/health"
echo "║                                          ║"
echo "║  Logs:  /tmp/searchrag-backend.log       ║"
echo "║         /tmp/searchrag-frontend.log      ║"
echo "║                                          ║"
echo "║  Press Ctrl+C to stop all services.      ║"
echo "╚══════════════════════════════════════════╝"
echo ""

# Keep running until Ctrl+C
wait
