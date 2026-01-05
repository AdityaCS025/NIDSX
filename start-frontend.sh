#!/bin/bash

# NIDS Frontend Startup Script  
# This script sets up and starts the React development server

echo "🎨 Starting NIDS Frontend Dashboard..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed."
    echo "Please install Node.js 16+ from https://nodejs.org"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is required but not installed."
    echo "Please install Node.js which includes npm"
    exit 1
fi

# Navigate to frontend directory
cd "$(dirname "$0")/frontend" || exit 1

# Check Node.js version
echo "📋 Checking Node.js version..."
node_version=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$node_version" -lt 16 ]; then
    echo "⚠️ Warning: Node.js 16+ recommended. Current version: $(node -v)"
fi

# Install dependencies
echo "📥 Installing frontend dependencies..."
npm install

# Start development server
echo "🌐 Starting React development server..."
echo "Frontend will be available at: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

npm start