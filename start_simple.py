"""
Simple NIDS Starter - Alternative startup method
For when the main.py script has npm detection issues
"""

import subprocess
import sys
import os
import time
from pathlib import Path

def start_nids_simple():
    """Simple startup method for NIDS"""
    print("🛡️  Starting NIDS System (Simple Method)")
    print("="*50)
    
    # Check if we're in the right directory
    if not Path("backend").exists() or not Path("frontend").exists():
        print("❌ Please run this script from the NIDS root directory")
        return
    
    try:
        # Start backend in background
        print("🚀 Starting backend server...")
        backend_cmd = [
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ] if not Path("backend/venv").exists() else []
        
        if backend_cmd:
            print("📥 Installing backend dependencies...")
            subprocess.run(backend_cmd, cwd="backend", check=True)
        
        print("🌐 Backend server starting at http://localhost:8000")
        backend_process = subprocess.Popen([
            sys.executable, "src/api.py"
        ], cwd="backend")
        
        # Wait a moment for backend to start
        time.sleep(3)
        
        # Try to start frontend
        print("🎨 Starting frontend server...")
        
        # Try different npm commands
        npm_commands = ["npm", "npm.cmd", "npm.exe", "npx"]
        frontend_started = False
        
        for npm_cmd in npm_commands:
            try:
                print(f"📥 Trying to install frontend deps with {npm_cmd}...")
                subprocess.run([npm_cmd, "install"], 
                             cwd="frontend", check=True, timeout=120)
                
                print(f"🌐 Starting frontend with {npm_cmd}...")
                print("Frontend will be available at: http://localhost:3000")
                
                # Start frontend
                subprocess.run([npm_cmd, "start"], cwd="frontend")
                frontend_started = True
                break
                
            except (subprocess.CalledProcessError, FileNotFoundError, subprocess.TimeoutExpired) as e:
                print(f"⚠️  {npm_cmd} failed: {e}")
                continue
        
        if not frontend_started:
            print("❌ Could not start frontend. Try manual setup:")
            print("   1. cd frontend")
            print("   2. npm install")  
            print("   3. npm start")
    
    except KeyboardInterrupt:
        print("\n🛑 Shutting down...")
        if 'backend_process' in locals():
            backend_process.terminate()
    
    except Exception as e:
        print(f"❌ Error: {e}")
        print("\n💡 Manual Setup Instructions:")
        print("Backend:")
        print("  cd backend")
        print("  python -m pip install -r requirements.txt")
        print("  python src/api.py")
        print("\nFrontend (in new terminal):")
        print("  cd frontend") 
        print("  npm install")
        print("  npm start")

if __name__ == "__main__":
    start_nids_simple()