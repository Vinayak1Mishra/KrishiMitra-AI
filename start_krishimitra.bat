@echo off
echo ===============================================================================
echo  🌾 Launching KrishiMitra AI (कृषिमित्र AI)
echo  B.Tech Major Project - Indian Agriculture Intelligence Engine
echo ===============================================================================
echo.

set PYTHON_CMD=python
if exist "%USERPROFILE%\miniforge3\python.exe" (
    set PYTHON_CMD="%USERPROFILE%\miniforge3\python.exe"
)

echo [1/2] Launching Backend API Engine (FastAPI) on port 8000...
start "KrishiMitra Backend API [FastAPI :8000]" cmd /k "cd backend && %PYTHON_CMD% run.py"

echo [2/2] Launching Frontend Development Server (Vite) on port 5173...
start "KrishiMitra Frontend UI [Vite :5173]" cmd /k "cd frontend && npm run dev"

echo.
echo ===============================================================================
echo  🚀 KrishiMitra AI is launching!
echo  • Web Application: http://localhost:5173
echo  • API Documentation: http://localhost:8000/api/docs
echo ===============================================================================
echo.
pause
