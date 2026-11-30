import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "KrishiMitra AI"
    TAGLINE: str = "Your Personal AI Farming Companion."
    VERSION: str = "1.0.0"
    DEBUG: bool = True
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # MongoDB
    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "krishimitra"

    # JWT Authentication
    JWT_SECRET_KEY: str = "krishimitra-super-secret-jwt-key-for-development-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000"

    # Uploads
    UPLOAD_DIR: str = "./data/uploads"
    MAX_UPLOAD_SIZE_MB: int = 10

    # AI Models
    DISEASE_MODEL_PATH: str = "./data/models/disease_model.h5"
    CROP_RECOMMEND_MODEL_PATH: str = "./data/models/crop_recommend.pkl"
    YIELD_MODEL_PATH: str = "./data/models/yield_predict.pkl"
    YOLO_MODEL_PATH: str = "./data/models/yolov8n.pt"

    # LLM Settings
    LLM_PROVIDER: str = "demo"
    LLM_API_KEY: str = ""
    LLM_MODEL_NAME: str = "gemini-1.5-flash"

    # Weather
    WEATHER_API_KEY: str = ""
    WEATHER_API_URL: str = "https://api.openweathermap.org/data/2.5"

    # WhatsApp Meta Cloud API
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    WHATSAPP_VERIFY_TOKEN: str = ""
    WHATSAPP_APP_SECRET: str = ""

    # Demo Mode
    DEMO_MODE: bool = True

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs("./data/models", exist_ok=True)
os.makedirs("./data/knowledge", exist_ok=True)
os.makedirs("./data/datasets", exist_ok=True)
