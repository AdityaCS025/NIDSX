import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  Play, 
  Square, 
  BarChart3, 
  Settings, 
  Info,
  CheckCircle,
  AlertCircle,
  Clock,
  Cpu
} from 'lucide-react';
import { ApiService } from '../services/api';
import { toast } from 'react-hot-toast';

const TrainingPanel = ({ systemStatus, onStatusUpdate }) => {
  const [trainingConfig, setTrainingConfig] = useState({
    epochs: 50,
    batch_size: 32,
    model_type: 'deep'
  });
  
  const [isTraining, setIsTraining] = useState(false);
  const [trainingProgress, setTrainingProgress] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [trainingHistory, setTrainingHistory] = useState([]);

  useEffect(() => {
    loadModelInfo();
    loadTrainingHistory();
  }, []);

  const loadModelInfo = async () => {
    try {
      const info = await ApiService.getModelInfo();
      setModelInfo(info);
    } catch (error) {
      console.error('Failed to load model info:', error);
    }
  };

  const loadTrainingHistory = () => {
    // Load training history from localStorage
    const history = JSON.parse(localStorage.getItem('nids_training_history') || '[]');
    setTrainingHistory(history);
  };

  const saveTrainingHistory = (entry) => {
    const history = [...trainingHistory, entry];
    setTrainingHistory(history);
    localStorage.setItem('nids_training_history', JSON.stringify(history));
  };

  const startTraining = async () => {
    if (!systemStatus.api_connected) {
      toast.error('Cannot start training: API not connected');
      return;
    }

    setIsTraining(true);
    setTrainingProgress({
      status: 'starting',
      message: 'Initializing training...',
      startTime: new Date()
    });

    try {
      const result = await ApiService.trainModel(
        trainingConfig.epochs,
        trainingConfig.batch_size,
        trainingConfig.model_type
      );

      // Simulate training progress (since the actual training happens in background)
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += Math.random() * 5;
        if (progress >= 100) {
          progress = 100;
          clearInterval(progressInterval);
          
          setTrainingProgress({
            status: 'completed',
            message: 'Training completed successfully!',
            progress: 100,
            endTime: new Date()
          });
          
          // Save training history
          saveTrainingHistory({
            timestamp: new Date().toISOString(),
            config: trainingConfig,
            status: 'completed',
            result: result
          });
          
          // Update system status
          onStatusUpdate(prev => ({
            ...prev,
            model_loaded: true
          }));
          
          toast.success('Model training completed successfully!');
          setIsTraining(false);
          
          // Reload model info
          setTimeout(loadModelInfo, 2000);
          
        } else {
          setTrainingProgress(prev => ({
            ...prev,
            status: 'training',
            message: `Training model... Epoch ${Math.floor(progress / 2)}/${trainingConfig.epochs}`,
            progress: progress
          }));
        }
      }, 1000);

    } catch (error) {
      setTrainingProgress({
        status: 'error',
        message: 'Training failed: ' + error.message,
        endTime: new Date()
      });
      
      saveTrainingHistory({
        timestamp: new Date().toISOString(),
        config: trainingConfig,
        status: 'failed',
        error: error.message
      });
      
      toast.error('Training failed: ' + error.message);
      setIsTraining(false);
    }
  };

  const stopTraining = () => {
    setIsTraining(false);
    setTrainingProgress({
      status: 'stopped',
      message: 'Training stopped by user',
      endTime: new Date()
    });
    toast.info('Training stopped');
  };

  const ModelArchitectureInfo = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <Brain className="h-5 w-5 mr-2" />
        Model Architecture
      </h3>
      
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-gray-800 p-3 rounded">
            <h4 className="text-sm font-medium text-gray-300 mb-1">Simple</h4>
            <p className="text-xs text-gray-400">
              2 hidden layers (64, 32 neurons)
              <br />Fast training, basic performance
            </p>
          </div>
          <div className="bg-gray-800 p-3 rounded border-2 border-blue-500">
            <h4 className="text-sm font-medium text-blue-300 mb-1">Deep (Recommended)</h4>
            <p className="text-xs text-gray-400">
              3 hidden layers (128, 64, 32 neurons)
              <br />Balanced performance and speed
            </p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <h4 className="text-sm font-medium text-gray-300 mb-1">Advanced</h4>
            <p className="text-xs text-gray-400">
              4+ layers with residual connections
              <br />Best performance, slower training
            </p>
          </div>
        </div>

        {modelInfo && modelInfo.model_loaded && (
          <div className="bg-green-900 bg-opacity-20 border border-green-500 rounded p-4">
            <h4 className="text-green-300 font-medium mb-2 flex items-center">
              <CheckCircle className="h-4 w-4 mr-2" />
              Current Model Status
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Input Dimension:</span>
                <span className="text-white">{modelInfo.input_dimension}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Parameters:</span>
                <span className="text-white">{modelInfo.total_parameters?.toLocaleString()}</span>
              </div>
              <div className="mt-3">
                <details>
                  <summary className="text-blue-400 cursor-pointer hover:text-blue-300">
                    View Model Summary
                  </summary>
                  <pre className="mt-2 text-xs bg-gray-800 p-2 rounded overflow-x-auto">
                    {modelInfo.model_summary}
                  </pre>
                </details>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const TrainingConfigCard = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <Settings className="h-5 w-5 mr-2" />
        Training Configuration
      </h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Model Architecture
          </label>
          <select
            value={trainingConfig.model_type}
            onChange={(e) => setTrainingConfig(prev => ({ ...prev, model_type: e.target.value }))}
            disabled={isTraining}
            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500 disabled:opacity-50"
          >
            <option value="simple">Simple (Fast)</option>
            <option value="deep">Deep (Recommended)</option>
            <option value="advanced">Advanced (Best Performance)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Training Epochs: {trainingConfig.epochs}
          </label>
          <input
            type="range"
            min="10"
            max="200"
            step="10"
            value={trainingConfig.epochs}
            onChange={(e) => setTrainingConfig(prev => ({ ...prev, epochs: parseInt(e.target.value) }))}
            disabled={isTraining}
            className="w-full disabled:opacity-50"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>10 (Fast)</span>
            <span>200 (Thorough)</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Batch Size: {trainingConfig.batch_size}
          </label>
          <input
            type="range"
            min="8"
            max="128"
            step="8"
            value={trainingConfig.batch_size}
            onChange={(e) => setTrainingConfig(prev => ({ ...prev, batch_size: parseInt(e.target.value) }))}
            disabled={isTraining}
            className="w-full disabled:opacity-50"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>8 (Small)</span>
            <span>128 (Large)</span>
          </div>
        </div>

        <div className="bg-blue-900 bg-opacity-20 border border-blue-500 rounded p-3">
          <h4 className="text-blue-300 font-medium mb-2 flex items-center">
            <Info className="h-4 w-4 mr-2" />
            Training Estimates
          </h4>
          <div className="space-y-1 text-sm text-gray-300">
            <div className="flex justify-between">
              <span>Estimated Time:</span>
              <span>{Math.ceil(trainingConfig.epochs / 10)} - {Math.ceil(trainingConfig.epochs / 5)} minutes</span>
            </div>
            <div className="flex justify-between">
              <span>Memory Usage:</span>
              <span>{trainingConfig.model_type === 'advanced' ? 'High' : trainingConfig.model_type === 'deep' ? 'Medium' : 'Low'}</span>
            </div>
            <div className="flex justify-between">
              <span>Expected Performance:</span>
              <span>{trainingConfig.model_type === 'advanced' ? 'Best' : trainingConfig.model_type === 'deep' ? 'Good' : 'Basic'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const TrainingProgressCard = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <BarChart3 className="h-5 w-5 mr-2" />
        Training Progress
      </h3>
      
      {trainingProgress ? (
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            {trainingProgress.status === 'training' && (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
            )}
            {trainingProgress.status === 'completed' && (
              <CheckCircle className="h-5 w-5 text-green-500" />
            )}
            {trainingProgress.status === 'error' && (
              <AlertCircle className="h-5 w-5 text-red-500" />
            )}
            {trainingProgress.status === 'stopped' && (
              <Square className="h-5 w-5 text-yellow-500" />
            )}
            
            <span className={`font-medium ${
              trainingProgress.status === 'completed' ? 'text-green-300' :
              trainingProgress.status === 'error' ? 'text-red-300' :
              trainingProgress.status === 'stopped' ? 'text-yellow-300' :
              'text-blue-300'
            }`}>
              {trainingProgress.message}
            </span>
          </div>

          {trainingProgress.progress !== undefined && (
            <div>
              <div className="flex justify-between text-sm text-gray-400 mb-1">
                <span>Progress</span>
                <span>{Math.round(trainingProgress.progress)}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${trainingProgress.progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Started:</span>
              <div className="text-white">
                {trainingProgress.startTime?.toLocaleTimeString()}
              </div>
            </div>
            {trainingProgress.endTime && (
              <div>
                <span className="text-gray-400">
                  {trainingProgress.status === 'completed' ? 'Completed:' : 'Ended:'}
                </span>
                <div className="text-white">
                  {trainingProgress.endTime.toLocaleTimeString()}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <Cpu className="h-16 w-16 mx-auto mb-4 text-gray-600" />
          <h4 className="text-lg font-medium text-gray-400 mb-2">Ready to Train</h4>
          <p className="text-gray-500">
            Configure training parameters and click start to begin model training
          </p>
        </div>
      )}
    </div>
  );

  const TrainingHistoryCard = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <Clock className="h-5 w-5 mr-2" />
        Training History
      </h3>
      
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {trainingHistory.length > 0 ? (
          trainingHistory.slice().reverse().map((entry, index) => (
            <div key={index} className={`p-3 rounded border-l-4 ${
              entry.status === 'completed' ? 'border-green-500 bg-green-900 bg-opacity-20' :
              entry.status === 'failed' ? 'border-red-500 bg-red-900 bg-opacity-20' :
              'border-yellow-500 bg-yellow-900 bg-opacity-20'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-white">
                  {entry.config.model_type} Model
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
              <div className="text-sm text-gray-300">
                Epochs: {entry.config.epochs} | Batch Size: {entry.config.batch_size}
              </div>
              <div className={`text-xs mt-1 ${
                entry.status === 'completed' ? 'text-green-400' :
                entry.status === 'failed' ? 'text-red-400' :
                'text-yellow-400'
              }`}>
                Status: {entry.status}
                {entry.error && (
                  <span className="text-red-400"> - {entry.error}</span>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 mx-auto mb-2 opacity-50 text-gray-600" />
            <p className="text-gray-400">No training history</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Model Training</h1>
          <p className="text-gray-400 mt-1">
            Train and configure the neural network for network intrusion detection
          </p>
        </div>
        
        <div className="flex gap-2">
          {!isTraining ? (
            <button
              onClick={startTraining}
              disabled={!systemStatus.api_connected}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white px-6 py-2 rounded flex items-center gap-2 transition-colors duration-200"
            >
              <Play className="h-4 w-4" />
              Start Training
            </button>
          ) : (
            <button
              onClick={stopTraining}
              className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded flex items-center gap-2 transition-colors duration-200"
            >
              <Square className="h-4 w-4" />
              Stop Training
            </button>
          )}
        </div>
      </div>

      {/* System Status Warning */}
      {!systemStatus.api_connected && (
        <div className="bg-red-900 bg-opacity-20 border border-red-500 rounded p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <span className="text-red-300 font-medium">
              API Connection Required
            </span>
          </div>
          <p className="text-red-200 mt-1 text-sm">
            Please ensure the backend API is running and accessible to start model training.
          </p>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <ModelArchitectureInfo />
          <TrainingConfigCard />
        </div>
        
        <div className="space-y-6">
          <TrainingProgressCard />
          <TrainingHistoryCard />
        </div>
      </div>
    </div>
  );
};

export default TrainingPanel;