import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

import uvicorn
from app.core.config import settings

if __name__ == "__main__":
    print(f"🌾 Starting {settings.PROJECT_NAME} on http://{settings.HOST}:{settings.PORT}")
    print(f"📖 Swagger API Docs: http://localhost:{settings.PORT}/api/docs")
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
