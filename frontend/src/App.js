import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import AlertsPanel from './components/AlertsPanel';
import PredictionPanel from './components/PredictionPanel';
import TrainingPanel from './components/TrainingPanel';
import { ApiService } from './services/api';
import { WebSocketService } from './services/websocket';

function App() {
  const [systemStatus, setSystemStatus] = useState({
    model_loaded: false,
    processor_loaded: false,
    api_connected: false
  });

  const [statistics, setStatistics] = useState({
    total_predictions: 0,
    attacks_detected: 0,
    normal_traffic: 0,
    attack_rate: 0,
    uptime: '0:00:00',
    last_prediction: null
  });

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initialize services and check system status
    const initializeApp = async () => {
      try {
        setLoading(true);
        
        // Check API health
        const healthResponse = await ApiService.checkHealth();
        setSystemStatus(prev => ({
          ...prev,
          model_loaded: healthResponse.model_loaded,
          processor_loaded: healthResponse.processor_loaded,
          api_connected: true
        }));

        // Load initial statistics
        const statsResponse = await ApiService.getStatistics();
        setStatistics(statsResponse);

        // Load initial alerts
        const alertsResponse = await ApiService.getAlerts(20);
        setAlerts(alertsResponse);

        // Initialize WebSocket connection
        WebSocketService.connect();
        WebSocketService.onAlert((alert) => {
          setAlerts(prev => [alert, ...prev.slice(0, 99)]); // Keep last 100 alerts
        });

      } catch (error) {
        console.error('Failed to initialize app:', error);
        setSystemStatus(prev => ({ ...prev, api_connected: false }));
      } finally {
        setLoading(false);
      }
    };

    initializeApp();

    // Polling for statistics updates
    const statsInterval = setInterval(async () => {
      try {
        const statsResponse = await ApiService.getStatistics();
        setStatistics(statsResponse);
      } catch (error) {
        console.error('Failed to update statistics:', error);
      }
    }, 5000); // Update every 5 seconds

    return () => {
      clearInterval(statsInterval);
      WebSocketService.disconnect();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-xl text-gray-300">Initializing NIDS Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-900">
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#374151',
              color: '#f3f4f6',
              border: '1px solid #4b5563'
            },
          }}
        />
        
        <Navbar systemStatus={systemStatus} />
        
        <main className="pt-16">
          <Routes>
            <Route 
              path="/" 
              element={
                <Dashboard 
                  statistics={statistics}
                  alerts={alerts.slice(0, 10)}
                  systemStatus={systemStatus}
                />
              } 
            />
            <Route 
              path="/alerts" 
              element={
                <AlertsPanel 
                  alerts={alerts}
                  onAlertsUpdate={setAlerts}
                />
              } 
            />
            <Route 
              path="/predict" 
              element={<PredictionPanel />} 
            />
            <Route 
              path="/train" 
              element={
                <TrainingPanel 
                  systemStatus={systemStatus}
                  onStatusUpdate={setSystemStatus}
                />
              } 
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;