import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.config import settings
from app.core.database import engine, Base
from app.db.seed import seed_database
from app.scheduler.jobs import run_fusion_cycle
from app.clients.aisstream import start_aisstream_listener, flush_ais_vessels
from app.auth.router import router as auth_router
from app.routers.vessels import router as vessels_router
from app.routers.routes import router as routes_router
from app.routers.risks import router as risks_router
from app.routers.recommendations import router as recommendations_router
from app.routers.refinery import router as refinery_router
from app.routers.alerts import router as alerts_router
from app.routers.prices import router as prices_router
from app.routers.spr import router as spr_router
from app.routers.health import router as health_router
from app.routers.reports import router as reports_router
from app.routers.assistant import router as assistant_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sakshamai.main")

scheduler = AsyncIOScheduler()

@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.SECRET_KEY == "saksham_ai_secret_key_change_in_production_2026":
        logger.warning(
            "SECURITY WARNING: SECRET_KEY is still the default dev value. "
            "Set a real SECRET_KEY in your environment before deploying "
            "to production — auth tokens can otherwise be forged."
        )
    if "*" in settings.CORS_ORIGINS:
        logger.warning(
            "SECURITY WARNING: CORS_ORIGINS includes '*' — this is unsafe "
            "combined with allow_credentials=True. Set explicit origins."
        )

    # Initialize DB tables and seed data on startup
    logger.info("Initializing database tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    try:
        logger.info("Seeding database...")
        await seed_database()
    except Exception as exc:
        logger.warning("Database seed completed/skipped: %s", exc)

    # Start APScheduler background loop for rapid 1s live data fusion
    scheduler.add_job(
        run_fusion_cycle,
        "interval",
        seconds=1,
        id="fusion_cycle",
        max_instances=3,
        replace_existing=True,
    )

    # Start AISStream WebSocket task and flusher job if key is provided
    if settings.AISSTREAM_API_KEY:
        import asyncio
        logger.info("AISSTREAM_API_KEY detected. Starting live AISStream WebSocket listener and scheduler...")
        asyncio.create_task(start_aisstream_listener())
        scheduler.add_job(
            flush_ais_vessels,
            "interval",
            seconds=5,
            id="flush_ais_vessels",
            max_instances=1,
            replace_existing=True,
        )

    scheduler.start()
    logger.info("APScheduler started: rapid live fusion cycle running every 1 second")

    yield

    scheduler.shutdown()
    logger.info("Shutting down SakshamAI Backend...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all Routers under /api
api_prefix = settings.API_V1_STR
app.include_router(auth_router, prefix=api_prefix)
app.include_router(vessels_router, prefix=api_prefix)
app.include_router(routes_router, prefix=api_prefix)
app.include_router(risks_router, prefix=api_prefix)
app.include_router(recommendations_router, prefix=api_prefix)
app.include_router(refinery_router, prefix=api_prefix)
app.include_router(alerts_router, prefix=api_prefix)
app.include_router(prices_router, prefix=api_prefix)
app.include_router(spr_router, prefix=api_prefix)
app.include_router(health_router, prefix=api_prefix)
app.include_router(reports_router, prefix=api_prefix)
app.include_router(assistant_router, prefix=api_prefix)

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "docs": "/docs",
    }
