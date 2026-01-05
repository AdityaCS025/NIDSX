@echo off
REM NIDS Frontend Startup Script for Windows
REM This script sets up and starts the React development server

echo 🎨 Starting NIDS Frontend Dashboard...

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is required but not installed.
    echo Please install Node.js 16+ from https://nodejs.org
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if errorlevel 1 (
    echo ❌ npm is required but not installed.
    echo Please install Node.js which includes npm
    pause
    exit /b 1
)

REM Navigate to frontend directory
cd /d "%~dp0frontend"

REM Check Node.js version
echo 📋 Checking Node.js version...
for /f "tokens=1 delims=." %%a in ('node -v') do set node_major=%%a
set node_major=%node_major:v=%
if %node_major% lss 16 (
    echo ⚠️ Warning: Node.js 16+ recommended. Current version: 
    node -v
)

REM Install dependencies
echo 📥 Installing frontend dependencies...
npm install

REM Start development server
echo 🌐 Starting React development server...
echo Frontend will be available at: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

npm start

pause