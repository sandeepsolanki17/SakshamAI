# SakshamAI · सक्षम AI
### National Energy Security & Maritime Resiliency Command Platform

[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Docker](https://img.shields.io/badge/Docker-Supported-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com)
[![Mapbox](https://img.shields.io/badge/Mapbox_GL-3D_Globe-00c8b4?style=flat-square&logo=mapbox&logoColor=white)](https://www.mapbox.com)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

**SakshamAI (सक्षम AI)** is a high-performance, real-time national critical-infrastructure command center designed to fuse geopolitical risk indices, maritime AIS feeds, oil spot pricing, and strategic refinery parameters into a unified operational command console. 

Engineered with custom Mapbox GL JS 3D globe visualizations and advanced resilience patterns, the platform enables defense and energy planners to coordinate strategic oil reserves, evaluate shipping lane anomalies, and run what-if simulation scenarios dynamically.

> [!NOTE]
> **Operational Status Alert:** All data pipelines represent simulated telemetry designed for hackathons, critical-infrastructure demos, and resilience simulation. No live operational systems are connected.

---

## ⚡ Core Operational Capabilities

```mermaid
graph TD
    A[Geopolitical Risk Drivers] -->|News / Sentiment| E[Consensus Fusion Engine]
    B[AIS Vessel Telemetry] -->|Dynamic Sea Routing| E
    C[Oil Market Prices] -->|Arbitrage & Spreads| E
    D[Strategic Reserves Status] -->|Drawdown Multipliers| E
    E -->|Unified Risk Stream| F[Command Center Dashboards]
    F -->|Operator Action| G[Strategic What-If Sandbox]
    G -->|Dynamic Override| A
```

### 1. 🔴 Active "What-If" Simulation Sandbox
Planners can simulate chokepoint blockades (e.g. closing the Strait of Hormuz or the Red Sea) in real-time. Toggling a blockade instantly overrides risk scores (`hazardScore: 15 / Critical Crisis`), re-routes ships onto bypass routes, scales Strategic Petroleum Reserve drawdown parameters, and recalculates alternative grade pricing.

### 2. 🗺️ High-Fidelity Geo-Positioning & 3D Globe
Utilizes Mapbox GL JS to plot vessel movements dynamically along real-world shipping tracks. Corrects coordinates to ensure all vessels remain in-water, automatically rerouting vessels to outer waterways (like the Gulf of Oman bypass or around the Cape of Good Hope) when chokepoints are closed.

### 3. 🛢️ Strategic Petroleum Reserves (SPR) Optimizer
Monitors India's energy reserve health. Replaces static reserve reports with dynamic Days Cover calculations (`daysCover = volume / drawdown_rate`). Automatically triggers a **1.5x War-Risk Drawdown Multiplier** if Hormuz hazard levels exceed the critical threshold (`65`).

### 4. 💰 Financial Arbitrage & Cost Impact Analysis
Integrates cargo size rules (2,000,000 bbl for VLCC / 1,000,000 bbl for Suezmax) to calculate the financial impact of alternative routing layouts. Displays real-time estimated avoided premiums when choosing alternative crude grades.

### 5. 🕒 Timezone-Aware Monospace Ribbon HUDs
Eliminated timezone offset mismatches (GMT vs IST +05:30) on client-side status ribbons. Telemetry headers dynamically pulse **`UPD JUST NOW`** or **`3s ago`** relative to database timestamps.

---

## 🐳 Run with Docker (Recommended)

### Prerequisites:
* **Docker Engine** v24.0+
* **Docker Compose** v2.20+

### 1-Command Startup:
```bash
# 1. Clone & prepare environment files
cp .env.example .env

# 2. Build and launch all services in detached mode
docker compose up -d --build
```

### Accessing Portals:
* 🖥️ **Frontend Portal:** [http://localhost:5173](http://localhost:5173) (Served via Nginx)
* ⚙️ **Backend FastAPI docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
* 🩺 **Backend Health API:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

---

## 💻 Local Development (Native Python & Node)

### Frontend (React/Vite):
```bash
cd frontend
npm install
npm run dev
# Vite runs local development server at http://localhost:5173
```

### Backend (FastAPI):
```bash
cd backend
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Unix:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## 📂 Codebase Directory Map

```
├── backend/
│   ├── app/
│   │   ├── core/           # Database configuration & Native Bcrypt security
│   │   ├── db/             # SQLAlchemy Models & 90-day Delay seed data
│   │   ├── routers/        # Risks, Refinery, Recommendations, Reports REST API
│   │   └── services/       # Drawdown triggers, routing algorithms, calculations
│   └── tests/              # 6/6 Pytest suite (coverage bounds, consensus, tiers)
│
├── frontend/
│   ├── src/
│   │   ├── api/            # Resilient API Seam with Circuit-Breakers
│   │   ├── components/     # UI Panel, Gauge, StatTile HUD controls
│   │   ├── features/
│   │   │   ├── admin/      # Pipeline status & Incident logs
│   │   │   ├── analyst/    # Recharts price chart & 90-day Corridor delays graph
│   │   │   ├── logistics/  # What-If Simulation Sandbox console
│   │   │   └── operator/   # Crude grades Recommendations & fused Hazard gauges
│   │   └── lib/            # Timezone-aware date formatters (ensureUtcIso)
│   └── nginx.conf          # SPA Nginx config with /api/ proxying
```

---

## ⚙️ Operational REST API Surface

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/login` | `POST` | Authenticates demo roles (Operator, Advisor, Analyst, Admin) |
| `/api/corridor-risks` | `GET` | Fetches active chokepoints risk levels and stats |
| `/api/corridor-risks/{id}/toggle` | `POST` | Toggles dynamic corridor blockades inside sandbox |
| `/api/risk-scores` | `GET` | Computes fused route hazard scores with agent drivers |
| `/api/recommendations/{id}`| `GET` | Computes alternate crudes, pricing, and cost savings |
| `/api/spr` | `GET` | Evaluates Strategic Petroleum Reserves, volume, and days cover |
| `/api/delays` | `GET` | Returns 90-day historic transit delays data |

---

## 🧪 Testing and Verification

Ensure code quality and logic boundaries by executing the backend pytest suite inside Docker:

```bash
# Run backend service unit tests
docker exec sakshamai-backend python -m pytest tests/ -v
```

Verify frontend compilation and TypeScript type integrity:
```bash
cd frontend
npm run build
```

---

## 🔒 Security & Secrets Management
Rename all `.env.example` configurations to `.env` and assign secure API keys. The system requires:
* `GEMINI_API_KEY`: Feeds the AI Geopolitical Consensus agent.
* `EIA_API_KEY`: Supplies baseline historical energy market data.
* `SECRET_KEY`: Signs session tokens using native JWT encryption.
