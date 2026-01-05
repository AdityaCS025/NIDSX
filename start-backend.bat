@echo off
REM NIDS Backend Startup Script for Windows
REM This script sets up and starts the NIDS backend server

echo 🚀 Starting NIDS Backend Server...

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is required but not installed.
    echo Please install Python 3.8 or higher from https://python.org
    pause
    exit /b 1
)

REM Navigate to backend directory
cd /d "%~dp0backend"

REM Check if virtual environment exists
if not exist "venv" (
    echo 📦 Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo 🔧 Activating virtual environment...
call venv\Scripts\activate.bat

REM Upgrade pip
pip install --upgrade pip

REM Install requirements
echo 📥 Installing Python dependencies...
pip install -r requirements.txt

REM Copy environment file if it doesn't exist
if not exist ".env" (
    echo ⚙️ Setting up environment configuration...
    copy "..\config\.env" ".env"
)

REM Create necessary directories
if not exist "data" mkdir data
if not exist "models" mkdir models  
if not exist "logs" mkdir logs

REM Start the API server
echo 🌐 Starting NIDS API server...
echo Backend will be available at: http://localhost:8000
echo API Documentation: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop the server
echo.

cd src
python api.py

pause