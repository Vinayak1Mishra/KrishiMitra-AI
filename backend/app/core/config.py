import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DATA_DIR = os.path.join(BACKEND_DIR, "data")
MODELS_DIR = os.path.join(DATA_DIR, "models")

# Vercel sets VERCEL=1. Its filesystem is read-only except /tmp.
IS_SERVERLESS = bool(os.environ.get("VERCEL"))

DEFAULT_JWT_SECRET = "krishimitra-super-secret-jwt-key-for-development-change-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=os.path.join(BACKEND_DIR, ".env"), extra="allow"
    )

    PROJECT_NAME: str = "KrishiMitra AI"
    TAGLINE: str = "Your Personal AI Farming Companion."
    VERSION: str = "1.1.0"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # MongoDB. On Vercel, leave empty to run as a demo without saved accounts.
    MONGODB_URL: str = "" if IS_SERVERLESS else "mongodb://localhost:27017"
    DATABASE_NAME: str = "krishimitra"

    # JWT Authentication
    JWT_SECRET_KEY: str = DEFAULT_JWT_SECRET
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # CORS (only needed when the frontend is hosted on another domain)
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000"

    # Uploads are processed in memory. Vercel rejects request bodies above 4.5 MB.
    MAX_UPLOAD_SIZE_MB: int = 10

    # Image checks
    BLUR_THRESHOLD: float = 25.0
    CONFIDENCE_THRESHOLD: float = 0.60
    ENTROPY_THRESHOLD: float = 1.50

    # Optional trained CNN checkpoint (needs torch installed, so local use only)
    DISEASE_MODEL_PATH: str = os.path.join(MODELS_DIR, "disease_model.pth")

    # LLM: demo / gemini / groq / openai
    LLM_PROVIDER: str = "demo"
    LLM_API_KEY: str = ""
    LLM_MODEL_NAME: str = ""

    # WhatsApp Meta Cloud API
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    WHATSAPP_VERIFY_TOKEN: str = ""
    WHATSAPP_APP_SECRET: str = ""

    DEMO_MODE: bool = True

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def llm_enabled(self) -> bool:
        return bool(self.LLM_API_KEY) and self.LLM_PROVIDER in ("gemini", "groq", "openai")


settings = Settings()
settings.JWT_SECRET_KEY = settings.JWT_SECRET_KEY or DEFAULT_JWT_SECRET  # an empty value in .env means "not set"

if IS_SERVERLESS and settings.MONGODB_URL and settings.JWT_SECRET_KEY == DEFAULT_JWT_SECRET:
    raise RuntimeError(
        "Set JWT_SECRET_KEY in the Vercel environment variables. The default key is public "
        "in the repository, so anyone could sign in as any farmer."
    )
