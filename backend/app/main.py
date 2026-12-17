from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import database
from app.api.routes.auth import router as auth_router
from app.api.routes.farms import router as farms_router
from app.api.routes.crop_recommendation import router as crop_rec_router
from app.api.routes.disease_detection import router as disease_router
from app.api.routes.assistant import router as assistant_router
from app.api.routes.voice import router as voice_router
from app.api.routes.reports import router as reports_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.whatsapp import router as whatsapp_router
from app.api.routes.admin import router as admin_router
from app.api.routes.produce import router as produce_router
from app.models.schemas import HealthCheckResponse

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application startup and shutdown events."""
    print("🌾 Starting KrishiMitra AI Backend Engine...")
    await database.ensure()
    yield
    print("🛑 Shutting down KrishiMitra AI Backend...")
    await database.disconnect()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "**KrishiMitra AI** - Your Personal AI Farming Companion.\n\n"
        "Agricultural advisory API for farmers:\n"
        "- 🔐 Secure Farmer Registration & JWT Authentication\n"
        "- 🌾 Personal Farm Memory (Land, Soil pH, NPK, Crop Cycles)\n"
        "- 🔍 AI Crop Disease Diagnostics (Crop Doctor)\n"
        "- 🤖 Context-Aware AI Farming Assistant (Hindi & English)\n"
        "- 🎙️ Voice Assistant & WhatsApp Cloud API Integration\n"
        "- 📈 Smart Crop Recommendation (Random Forest ML) & Yield Predictor"
    ),
    version=settings.VERSION,
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
    lifespan=lifespan
)

# Configure CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def connect_database(request: Request, call_next):
    """Serverless hosts may skip startup events, so connect on the first request too."""
    await database.ensure()
    return await call_next(request)

# Mount API Routers
app.include_router(auth_router, prefix="/api")
app.include_router(farms_router, prefix="/api")
app.include_router(crop_rec_router, prefix="/api")
app.include_router(disease_router, prefix="/api")
app.include_router(assistant_router, prefix="/api")
app.include_router(voice_router, prefix="/api")
app.include_router(reports_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(whatsapp_router, prefix="/api")
app.include_router(admin_router, prefix="/api")
app.include_router(produce_router, prefix="/api")

@app.get("/", tags=["General"])
async def root():
    """Root entry point with service metadata."""
    return {
        "app": settings.PROJECT_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION,
        "status": "online",
        "docs_url": "/api/docs",
        "health_check": "/api/health"
    }

@app.get("/api/health", response_model=HealthCheckResponse, tags=["General"])
async def health_check():
    """Verify system health and database connectivity."""
    db_mode = "MongoDB" if database.is_connected else "In-memory (demo)"
    return HealthCheckResponse(
        status="healthy",
        app_name=settings.PROJECT_NAME,
        version=settings.VERSION,
        database_connected=database.is_connected,
        database_mode=db_mode,
        demo_mode=settings.DEMO_MODE
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
