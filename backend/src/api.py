"""
FastAPI web server for Network Intrusion Detection System (NIDS)
Provides REST API endpoints for machine learning model predictions and alerts
"""

from fastapi import FastAPI, HTTPException, BackgroundTasks, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import uvicorn
import numpy as np
import pandas as pd
import logging
import os
import asyncio
import json
from datetime import datetime, timedelta
from collections import deque
import threading
import time

# Import our custom modules
from nids_model import NIDSModel
from data_processor import NIDSDataProcessor

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="NIDS API",
    description="Network Intrusion Detection System API for real-time threat detection",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
nids_model: Optional[NIDSModel] = None
data_processor: Optional[NIDSDataProcessor] = None
alerts_queue = deque(maxlen=1000)  # Store last 1000 alerts
statistics = {
    "total_predictions": 0,
    "attacks_detected": 0,
    "normal_traffic": 0,
    "uptime_start": datetime.now(),
    "last_prediction": None
}

# WebSocket connections for real-time updates
active_connections: List[WebSocket] = []

# Pydantic models for API requests/responses
class NetworkTraffic(BaseModel):
    """Model for single network traffic sample"""
    duration: float = Field(default=0.0, description="Connection duration")
    protocol_type: str = Field(default="tcp", description="Protocol type (tcp, udp, icmp)")
    service: str = Field(default="http", description="Network service")
    flag: str = Field(default="SF", description="Connection flag")
    src_bytes: float = Field(default=0.0, description="Source bytes")
    dst_bytes: float = Field(default=0.0, description="Destination bytes")
    land: int = Field(default=0, description="Land attack indicator")
    wrong_fragment: int = Field(default=0, description="Wrong fragment count")
    urgent: int = Field(default=0, description="Urgent packet count")
    hot: int = Field(default=0, description="Hot indicator")
    num_failed_logins: int = Field(default=0, description="Failed login attempts")
    logged_in: int = Field(default=0, description="Login status")
    count: int = Field(default=1, description="Connection count")
    srv_count: int = Field(default=1, description="Service count")
    # Additional fields can be added as needed

class PredictionRequest(BaseModel):
    """Model for prediction requests"""
    traffic_data: NetworkTraffic
    threshold: float = Field(default=0.5, ge=0.0, le=1.0, description="Classification threshold")

class BatchPredictionRequest(BaseModel):
    """Model for batch prediction requests"""
    traffic_batch: List[NetworkTraffic]
    threshold: float = Field(default=0.5, ge=0.0, le=1.0, description="Classification threshold")

class PredictionResponse(BaseModel):
    """Model for prediction responses"""
    prediction: int = Field(description="0 for Normal, 1 for Attack")
    probability: float = Field(description="Attack probability")
    confidence: float = Field(description="Prediction confidence")
    label: str = Field(description="Human readable label")
    timestamp: str = Field(description="Prediction timestamp")

class AlertResponse(BaseModel):
    """Model for alert responses"""
    id: str
    timestamp: str
    threat_type: str
    severity: str
    source_ip: Optional[str]
    destination_ip: Optional[str]
    protocol: str
    confidence: float
    details: Dict[str, Any]

class StatisticsResponse(BaseModel):
    """Model for statistics responses"""
    total_predictions: int
    attacks_detected: int
    normal_traffic: int
    attack_rate: float
    uptime: str
    last_prediction: Optional[str]

class TrainingRequest(BaseModel):
    """Model for training requests"""
    epochs: int = Field(default=50, ge=1, le=500, description="Number of training epochs")
    batch_size: int = Field(default=32, ge=1, le=512, description="Training batch size")
    model_type: str = Field(default="deep", description="Model architecture type")

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize models and processors on startup"""
    global nids_model, data_processor
    
    try:
        logger.info("Initializing NIDS API...")
        
        # Initialize data processor
        data_processor = NIDSDataProcessor()
        
        # Try to load existing preprocessors
        if not data_processor.load_preprocessors():
            logger.warning("No existing preprocessors found. Will need to train model first.")
        
        # Initialize model
        nids_model = NIDSModel()
        
        # Try to load existing model (check both possible names)
        model_paths = [
            os.path.join("models", "nids_model_best.h5"),
            os.path.join("models", "nids_model.h5")
        ]
        
        model_loaded = False
        for model_path in model_paths:
            if os.path.exists(model_path):
                nids_model.load_model(model_path)
                logger.info(f"Loaded existing NIDS model from {model_path}")
                model_loaded = True
                break
        
        if not model_loaded:
            logger.warning("No existing model found. Use /train endpoint to train a model.")
        
        logger.info("NIDS API initialized successfully!")
        
    except Exception as e:
        logger.error(f"Error during startup: {e}")

# WebSocket manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                self.disconnect(connection)

manager = ConnectionManager()

# API Endpoints

@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint with API information"""
    return {
        "message": "NIDS API - Network Intrusion Detection System",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    model_loaded = nids_model is not None and nids_model.model is not None
    processor_loaded = data_processor is not None
    
    return {
        "status": "healthy",
        "model_loaded": model_loaded,
        "processor_loaded": processor_loaded,
        "timestamp": datetime.now().isoformat()
    }

@app.post("/predict", response_model=PredictionResponse)
async def predict_traffic(request: PredictionRequest):
    """Predict if network traffic is malicious or normal"""
    global statistics
    
    try:
        if nids_model is None or nids_model.model is None:
            raise HTTPException(status_code=503, detail="Model not loaded. Please train a model first.")
        
        if data_processor is None:
            raise HTTPException(status_code=503, detail="Data processor not initialized.")
        
        # Convert traffic data to dict
        traffic_dict = request.traffic_data.dict()
        
        # Preprocess the single sample
        processed_sample = data_processor.preprocess_single_sample(traffic_dict)
        
        # Make prediction
        result = nids_model.predict_single(processed_sample, threshold=request.threshold)
        
        # Update statistics
        statistics["total_predictions"] += 1
        statistics["last_prediction"] = datetime.now().isoformat()
        
        if result["prediction"] == 1:
            statistics["attacks_detected"] += 1
            
            # Create alert for attacks
            alert = {
                "id": f"alert_{int(time.time())}_{statistics['attacks_detected']}",
                "timestamp": datetime.now().isoformat(),
                "threat_type": "Network Attack",
                "severity": "high" if result["confidence"] > 0.8 else "medium",
                "protocol": traffic_dict.get("protocol_type", "unknown"),
                "confidence": result["confidence"],
                "details": {
                    "probability": result["probability"],
                    "traffic_data": traffic_dict
                }
            }
            
            alerts_queue.append(alert)
            
            # Broadcast alert to connected clients
            await manager.broadcast(json.dumps({"type": "alert", "data": alert}))
            
        else:
            statistics["normal_traffic"] += 1
        
        # Create response
        response = PredictionResponse(
            prediction=result["prediction"],
            probability=result["probability"],
            confidence=result["confidence"],
            label=result["label"],
            timestamp=datetime.now().isoformat()
        )
        
        return response
        
    except Exception as e:
        logger.error(f"Error in prediction: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/batch")
async def predict_batch(request: BatchPredictionRequest):
    """Predict multiple network traffic samples"""
    try:
        if nids_model is None or nids_model.model is None:
            raise HTTPException(status_code=503, detail="Model not loaded. Please train a model first.")
        
        if data_processor is None:
            raise HTTPException(status_code=503, detail="Data processor not initialized.")
        
        results = []
        
        for traffic_data in request.traffic_batch:
            traffic_dict = traffic_data.dict()
            processed_sample = data_processor.preprocess_single_sample(traffic_dict)
            result = nids_model.predict_single(processed_sample, threshold=request.threshold)
            
            response = PredictionResponse(
                prediction=result["prediction"],
                probability=result["probability"],
                confidence=result["confidence"],
                label=result["label"],
                timestamp=datetime.now().isoformat()
            )
            
            results.append(response)
        
        # Update statistics
        global statistics
        statistics["total_predictions"] += len(results)
        statistics["attacks_detected"] += sum(1 for r in results if r.prediction == 1)
        statistics["normal_traffic"] += sum(1 for r in results if r.prediction == 0)
        statistics["last_prediction"] = datetime.now().isoformat()
        
        return {"predictions": results, "count": len(results)}
        
    except Exception as e:
        logger.error(f"Error in batch prediction: {e}")
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {str(e)}")

@app.get("/alerts", response_model=List[AlertResponse])
async def get_alerts(limit: int = 50, severity: Optional[str] = None):
    """Get recent security alerts"""
    try:
        # Filter alerts by severity if specified
        filtered_alerts = list(alerts_queue)
        
        if severity:
            filtered_alerts = [alert for alert in filtered_alerts if alert.get("severity") == severity]
        
        # Sort by timestamp (newest first) and limit
        filtered_alerts.sort(key=lambda x: x["timestamp"], reverse=True)
        filtered_alerts = filtered_alerts[:limit]
        
        return filtered_alerts
        
    except Exception as e:
        logger.error(f"Error retrieving alerts: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve alerts: {str(e)}")

@app.get("/statistics", response_model=StatisticsResponse)
async def get_statistics():
    """Get system statistics"""
    try:
        uptime = datetime.now() - statistics["uptime_start"]
        attack_rate = (statistics["attacks_detected"] / max(statistics["total_predictions"], 1)) * 100
        
        return StatisticsResponse(
            total_predictions=statistics["total_predictions"],
            attacks_detected=statistics["attacks_detected"],
            normal_traffic=statistics["normal_traffic"],
            attack_rate=attack_rate,
            uptime=str(uptime),
            last_prediction=statistics["last_prediction"]
        )
        
    except Exception as e:
        logger.error(f"Error retrieving statistics: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve statistics: {str(e)}")

@app.post("/train")
async def train_model(request: TrainingRequest, background_tasks: BackgroundTasks):
    """Train or retrain the NIDS model"""
    try:
        global nids_model, data_processor
        
        # Add training task to background
        background_tasks.add_task(
            train_model_background, 
            request.epochs, 
            request.batch_size, 
            request.model_type
        )
        
        return {
            "message": "Training started in background",
            "epochs": request.epochs,
            "batch_size": request.batch_size,
            "model_type": request.model_type,
            "status": "training"
        }
        
    except Exception as e:
        logger.error(f"Error starting training: {e}")
        raise HTTPException(status_code=500, detail=f"Training failed to start: {str(e)}")

async def train_model_background(epochs: int, batch_size: int, model_type: str):
    """Background task for model training"""
    try:
        global nids_model, data_processor
        
        logger.info("Starting model training in background...")
        
        # Load and preprocess data
        train_df, test_df = data_processor.load_nsl_kdd_data()
        X_train_full, X_test, y_train_full, y_test = data_processor.preprocess_data(train_df, test_df)
        
        # Split for validation
        from sklearn.model_selection import train_test_split
        X_train, X_val, y_train, y_val = train_test_split(
            X_train_full, y_train_full, test_size=0.2, random_state=42, stratify=y_train_full
        )
        
        # Build and train model
        nids_model = NIDSModel()
        nids_model.build_model(input_dim=X_train.shape[1], model_type=model_type)
        
        metrics = nids_model.train(
            X_train, y_train, X_val, y_val,
            epochs=epochs, batch_size=batch_size,
            model_name="nids_model"
        )
        
        logger.info("Model training completed successfully!")
        
    except Exception as e:
        logger.error(f"Error in background training: {e}")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates"""
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo back or handle specific commands
            await websocket.send_text(f"Message received: {data}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.delete("/alerts")
async def clear_alerts():
    """Clear all alerts"""
    global alerts_queue
    alerts_queue.clear()
    return {"message": "All alerts cleared", "timestamp": datetime.now().isoformat()}

@app.get("/model/info")
async def get_model_info():
    """Get information about the current model"""
    try:
        if nids_model is None or nids_model.model is None:
            return {"model_loaded": False, "message": "No model loaded"}
        
        model_summary = []
        nids_model.model.summary(print_fn=lambda x: model_summary.append(x))
        
        return {
            "model_loaded": True,
            "input_dimension": nids_model.input_dim,
            "model_summary": "\\n".join(model_summary),
            "total_parameters": nids_model.model.count_params()
        }
        
    except Exception as e:
        logger.error(f"Error getting model info: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get model info: {str(e)}")

if __name__ == "__main__":
    uvicorn.run(
        "api:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True,
        log_level="info"
    )