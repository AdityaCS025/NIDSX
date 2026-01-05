"""
NIDS Main Entry Point
Comprehensive Network Intrusion Detection System
"""

import os
import sys
import subprocess
import threading
import time
import requests
from pathlib import Path

def print_banner():
    """Print system banner"""
    banner = """
╔══════════════════════════════════════════════════════════════════╗
║                                                                  ║
║   🛡️  NETWORK INTRUSION DETECTION SYSTEM (NIDS)  🛡️             ║
║                                                                  ║
║   🧠 Machine Learning-Based Cybersecurity Solution               ║
║   🌐 Real-time Network Traffic Analysis                         ║
║   📊 Interactive Web Dashboard                                   ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
    """
    print(banner)

def check_dependencies():
    """Check if required dependencies are installed"""
    print("🔍 Checking system dependencies...")
    
    # Check Python
    try:
        result = subprocess.run([sys.executable, "--version"], 
                              capture_output=True, text=True)
        print(f"✅ Python: {result.stdout.strip()}")
    except Exception as e:
        print(f"❌ Python not found: {e}")
        return False
    
    # Check Node.js
    try:
        result = subprocess.run(["node", "--version"], 
                              capture_output=True, text=True)
        print(f"✅ Node.js: {result.stdout.strip()}")
    except Exception as e:
        print(f"❌ Node.js not found: {e}")
        return False
    
    # Check npm (try multiple approaches on Windows)
    npm_found = False
    npm_commands = ["npm", "npm.cmd", "npm.exe"]
    
    for npm_cmd in npm_commands:
        try:
            result = subprocess.run([npm_cmd, "--version"], 
                                  capture_output=True, text=True)
            print(f"✅ npm: {result.stdout.strip()}")
            npm_found = True
            break
        except Exception:
            continue
    
    if not npm_found:
        print("⚠️ npm not found in PATH, but Node.js is installed.")
        print("💡 Trying alternative: using npx or checking Node.js installation")
        
        # Try to find npm through Node.js installation
        try:
            # Get Node.js path
            node_result = subprocess.run(["where", "node"] if os.name == 'nt' else ["which", "node"], 
                                       capture_output=True, text=True)
            if node_result.returncode == 0:
                node_path = Path(node_result.stdout.strip().split('\n')[0])
                npm_path = node_path.parent / "npm.cmd" if os.name == 'nt' else node_path.parent / "npm"
                
                if npm_path.exists():
                    result = subprocess.run([str(npm_path), "--version"], 
                                          capture_output=True, text=True)
                    print(f"✅ npm found: {result.stdout.strip()}")
                    npm_found = True
                else:
                    print("❌ npm not found. Please reinstall Node.js with npm included")
        except Exception as e:
            print(f"❌ Could not locate npm: {e}")
    
    return npm_found
    
    return True

def setup_backend():
    """Setup and start backend server"""
    print("\\n🚀 Setting up backend...")
    
    backend_dir = Path("backend")
    if not backend_dir.exists():
        print("❌ Backend directory not found")
        return False
    
    # Check if virtual environment exists
    venv_dir = backend_dir / "venv"
    if not venv_dir.exists():
        print("📦 Creating Python virtual environment...")
        try:
            result = subprocess.run([sys.executable, "-m", "venv", str(venv_dir)], 
                                   cwd=str(backend_dir), check=True, 
                                   capture_output=True, text=True)
            print("✅ Virtual environment created successfully")
        except subprocess.CalledProcessError as e:
            print(f"❌ Failed to create virtual environment: {e}")
            print(f"stdout: {e.stdout}")
            print(f"stderr: {e.stderr}")
            return False
        except Exception as e:
            print(f"❌ Unexpected error creating virtual environment: {e}")
            return False
    
    # Install requirements with better error handling
    print("📥 Installing backend dependencies...")
    if os.name == 'nt':  # Windows
        python_cmd = venv_dir / "Scripts" / "python.exe"
    else:  # Unix/Linux/MacOS
        python_cmd = venv_dir / "bin" / "python"
    
    # Use python -m pip for better reliability
    try:
        result = subprocess.run([str(python_cmd), "-m", "pip", "install", "--upgrade", "pip"], 
                               cwd=backend_dir, check=True)
        result = subprocess.run([str(python_cmd), "-m", "pip", "install", "-r", "requirements.txt"], 
                               cwd=backend_dir, check=True)
        print("✅ Backend dependencies installed successfully")
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install requirements: {e}")
        return False
    except Exception as e:
        print(f"❌ Unexpected error during installation: {e}")
        return False
    
    # Create necessary directories
    for dir_name in ["data", "models", "logs"]:
        (backend_dir / dir_name).mkdir(exist_ok=True)
    
    # Copy environment file
    env_file = backend_dir / ".env"
    if not env_file.exists():
        config_env = Path("config") / ".env"
        if config_env.exists():
            import shutil
            shutil.copy(config_env, env_file)
    
    return python_cmd

def setup_frontend():
    """Setup frontend dependencies"""
    print("\n🎨 Setting up frontend...")
    
    frontend_dir = Path("frontend")
    if not frontend_dir.exists():
        print("❌ Frontend directory not found")
        return False
    
    # Find npm command
    npm_cmd = find_npm_command()
    if not npm_cmd:
        print("❌ npm command not found")
        return False
    
    # Install dependencies
    print("📥 Installing frontend dependencies...")
    result = subprocess.run([npm_cmd, "install"], cwd=frontend_dir)
    
    return result.returncode == 0

def find_npm_command():
    """Find the correct npm command for the system"""
    npm_commands = ["npm", "npm.cmd", "npm.exe"]
    
    for npm_cmd in npm_commands:
        try:
            result = subprocess.run([npm_cmd, "--version"], 
                                  capture_output=True, text=True)
            if result.returncode == 0:
                return npm_cmd
        except Exception:
            continue
    
    # Try to find npm through Node.js installation
    try:
        if os.name == 'nt':
            node_result = subprocess.run(["where", "node"], capture_output=True, text=True)
        else:
            node_result = subprocess.run(["which", "node"], capture_output=True, text=True)
            
        if node_result.returncode == 0:
            node_path = Path(node_result.stdout.strip().split('\n')[0])
            npm_path = node_path.parent / ("npm.cmd" if os.name == 'nt' else "npm")
            
            if npm_path.exists():
                return str(npm_path)
    except Exception:
        pass
    
    return None

def start_backend_server(python_cmd):
    """Start backend server in a separate thread"""
    def run_backend():
        print("\\n🌐 Starting backend server...")
        backend_dir = Path("backend")
        subprocess.run([python_cmd, "src/api.py"], cwd=backend_dir)
    
    thread = threading.Thread(target=run_backend, daemon=True)
    thread.start()
    return thread

def start_frontend_server():
    """Start frontend server in a separate thread"""
    def run_frontend():
        print("\n🎨 Starting frontend server...")
        frontend_dir = Path("frontend")
        npm_cmd = find_npm_command()
        if npm_cmd:
            subprocess.run([npm_cmd, "start"], cwd=frontend_dir)
        else:
            print("❌ npm command not found for starting frontend")
    
    thread = threading.Thread(target=run_frontend, daemon=True)  
    thread.start()
    return thread

def wait_for_backend():
    """Wait for backend to be ready"""
    print("⏳ Waiting for backend to start...")
    
    for i in range(30):  # Wait up to 30 seconds
        try:
            response = requests.get("http://localhost:8000/health", timeout=2)
            if response.status_code == 200:
                print("✅ Backend is ready!")
                return True
        except requests.exceptions.RequestException:
            pass
        
        time.sleep(1)
        if i % 5 == 0:
            print(f"⏳ Still waiting... ({i}s)")
    
    print("❌ Backend failed to start within 30 seconds")
    return False

def show_urls():
    """Show application URLs"""
    print("\\n" + "="*60)
    print("🎉 NIDS System Started Successfully!")
    print("="*60)
    print("📊 Dashboard:     http://localhost:3000")
    print("🔌 API Server:    http://localhost:8000")  
    print("📚 API Docs:      http://localhost:8000/docs")
    print("🔍 Health Check:  http://localhost:8000/health")
    print("="*60)
    print("\\n💡 Quick Start Guide:")
    print("1. Open http://localhost:3000 in your browser")
    print("2. Go to Training panel to train the ML model")
    print("3. Use Prediction panel to test network traffic")
    print("4. Monitor Alerts panel for security threats")
    print("\\n⚠️  Note: Packet capture requires administrator privileges")
    print("\\n🛑 Press Ctrl+C to stop all servers")

def main():
    """Main entry point"""
    print_banner()
    
    # Check dependencies
    if not check_dependencies():
        print("\\n❌ Missing dependencies. Please install Python 3.8+ and Node.js 16+")
        return 1
    
    # Setup backend
    python_cmd = setup_backend()
    if not python_cmd:
        print("\\n❌ Backend setup failed")
        return 1
    
    # Setup frontend  
    if not setup_frontend():
        print("\\n❌ Frontend setup failed")
        return 1
    
    print("\\n✅ Setup completed successfully!")
    
    try:
        # Start servers
        backend_thread = start_backend_server(python_cmd)
        
        # Wait for backend to be ready
        if not wait_for_backend():
            return 1
        
        # Start frontend
        frontend_thread = start_frontend_server()
        
        # Give frontend time to start
        time.sleep(5)
        
        # Show URLs
        show_urls()
        
        # Keep main thread alive
        while True:
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\\n\\n🛑 Shutting down NIDS system...")
        print("✅ Goodbye!")
        return 0
    except Exception as e:
        print(f"\\n❌ Error: {e}")
        return 1

if __name__ == "__main__":
    sys.exit(main())