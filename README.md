# SakshamAI

SakshamAI is a full-stack energy-security and maritime-intelligence command center built with a FastAPI backend and a Vite/React frontend.

## Project Layout

```text
backend/   FastAPI app, services, schedulers, and tests
frontend/  Vite app, UI components, features, and assets
```

## Run Locally

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Run With Docker

```bash
cp .env.example .env
docker compose up -d --build
```

## Verification

```bash
cd frontend
npm run build
```

```bash
docker exec sakshamai-backend python -m pytest tests/ -v
```

## Notes

The repository uses simulated demo data and mock integrations unless real API keys and environment variables are supplied.
