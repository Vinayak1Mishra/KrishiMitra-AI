@echo off
echo ===============================================================================
echo  🌾 KrishiMitra AI - Master End-to-End Verification Test
echo ===============================================================================
echo.

set PYTHON_CMD=python
where miniforge3\python.exe >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=miniforge3\python.exe
) else (
    if exist "%USERPROFILE%\miniforge3\python.exe" (
        set PYTHON_CMD="%USERPROFILE%\miniforge3\python.exe"
    )
)

echo Using Python: %PYTHON_CMD%
%PYTHON_CMD% backend\scripts\test_master_e2e.py

echo.
pause
