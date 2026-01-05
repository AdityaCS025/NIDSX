import React, { useState } from 'react';
import { 
  Brain, 
  Play, 
  Upload, 
  Download, 
  RefreshCw,
  Target,
  Activity,
  FileText,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { ApiService } from '../services/api';

const PredictionPanel = () => {
  const [predictionMode, setPredictionMode] = useState('single'); // 'single' or 'batch'
  const [singleTraffic, setSingleTraffic] = useState({
    duration: 0,
    protocol_type: 'tcp',
    service: 'http',
    flag: 'SF',
    src_bytes: 0,
    dst_bytes: 0,
    land: 0,
    wrong_fragment: 0,
    urgent: 0,
    hot: 0,
    num_failed_logins: 0,
    logged_in: 0,
    count: 1,
    srv_count: 1
  });
  
  const [batchData, setBatchData] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [threshold, setThreshold] = useState(0.5);

  // Simple toast function
  const showToast = (message, type = 'info') => {
    console.log(`${type.toUpperCase()}: ${message}`);
    alert(`${type.toUpperCase()}: ${message}`);
  };

  const handleSinglePrediction = async () => {
    setLoading(true);
    try {
      const result = await ApiService.predictSingle(singleTraffic, threshold);
      setPredictions([{
        ...result,
        input_data: { ...singleTraffic },
        type: 'single'
      }]);
      
      showToast(
        result.label === 'Attack' 
          ? `🚨 Attack detected! Confidence: ${(result.confidence * 100).toFixed(1)}%`
          : `✅ Normal traffic detected. Confidence: ${(result.confidence * 100).toFixed(1)}%`,
        'success'
      );
    } catch (error) {
      showToast('Prediction failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBatchPrediction = async () => {
    if (batchData.length === 0) {
      showToast('No batch data to predict', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await ApiService.predictBatch(batchData, threshold);
      // Backend returns {predictions: [...], count: N}, we need the predictions array
      const results = response.predictions || response;
      
      setPredictions(results.map((pred, index) => ({
        ...pred,
        input_data: batchData[index],
        type: 'batch',
        index: index + 1
      })));
      
      const attackCount = results.filter(p => p.prediction === 1).length;
      showToast(
        `Batch prediction complete: ${attackCount}/${results.length} attacks detected`,
        'success'
      );
    } catch (error) {
      showToast('Batch prediction failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateSampleData = () => {
    if (predictionMode === 'single') {
      const sample = ApiService.generateSampleTraffic();
      setSingleTraffic(sample);
      showToast('Sample data generated', 'success');
    } else {
      const samples = ApiService.generateSampleBatch(10);
      setBatchData(samples);
      showToast('Sample batch data generated', 'success');
    }
  };

  const handleInputChange = (field, value) => {
    setSingleTraffic(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const exportPredictions = () => {
    if (predictions.length === 0) {
      showToast('No predictions to export', 'error');
      return;
    }

    try {
      const data = JSON.stringify(predictions, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `predictions-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Predictions exported successfully', 'success');
    } catch (error) {
      showToast('Failed to export predictions', 'error');
    }
  };

  const importBatchData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (Array.isArray(data)) {
          setBatchData(data);
          showToast(`Imported ${data.length} records`, 'success');
        } else {
          showToast('File must contain an array of traffic data', 'error');
        }
      } catch (error) {
        showToast('Invalid JSON file', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Network Traffic Prediction</h1>
          <p className="text-gray-400 mt-1">
            Test the ML model with custom network traffic data
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={generateSampleData}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors duration-200"
          >
            <RefreshCw className="h-4 w-4" />
            Generate Sample
          </button>
          
          {predictions.length > 0 && (
            <button
              onClick={exportPredictions}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors duration-200"
            >
              <Download className="h-4 w-4" />
              Export Results
            </button>
          )}
        </div>
      </div>

      {/* Mode Selector */}
      <div className="card p-4">
        <div className="flex items-center space-x-4">
          <span className="text-white font-medium">Prediction Mode:</span>
          <div className="flex space-x-2">
            <button
              onClick={() => setPredictionMode('single')}
              className={`px-4 py-2 rounded transition-colors duration-200 ${
                predictionMode === 'single'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Single Prediction
            </button>
            <button
              onClick={() => setPredictionMode('batch')}
              className={`px-4 py-2 rounded transition-colors duration-200 ${
                predictionMode === 'batch'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Batch Prediction
            </button>
          </div>
        </div>
      </div>

      {/* Threshold Setting */}
      <div className="card p-4">
        <div className="flex items-center space-x-4">
          <label className="text-white font-medium">Classification Threshold:</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="flex-1 max-w-xs"
          />
          <span className="text-white min-w-0 w-16 text-center">{threshold.toFixed(2)}</span>
        </div>
        <p className="text-sm text-gray-400 mt-2">
          Lower values = more sensitive (more alerts), Higher values = more selective (fewer alerts)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <div className="space-y-6">
          {predictionMode === 'single' ? (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <Target className="h-5 w-5 mr-2" />
                Network Traffic Parameters
              </h3>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Duration
                    </label>
                    <input
                      type="number"
                      value={singleTraffic.duration}
                      onChange={(e) => handleInputChange('duration', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Protocol Type
                    </label>
                    <select
                      value={singleTraffic.protocol_type}
                      onChange={(e) => handleInputChange('protocol_type', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="tcp">TCP</option>
                      <option value="udp">UDP</option>
                      <option value="icmp">ICMP</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Service
                    </label>
                    <select
                      value={singleTraffic.service}
                      onChange={(e) => handleInputChange('service', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="http">HTTP</option>
                      <option value="smtp">SMTP</option>
                      <option value="ftp">FTP</option>
                      <option value="ftp_data">FTP Data</option>
                      <option value="ssh">SSH</option>
                      <option value="telnet">Telnet</option>
                      <option value="domain">DNS</option>
                      <option value="private">Private</option>
                      <option value="pop_3">POP3</option>
                      <option value="finger">Finger</option>
                      <option value="imap4">IMAP4</option>
                      <option value="eco_i">Echo</option>
                      <option value="ecr_i">Echo Reply</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Connection Flag
                    </label>
                    <select
                      value={singleTraffic.flag}
                      onChange={(e) => handleInputChange('flag', e.target.value)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="SF">SF (Normal)</option>
                      <option value="S0">S0 (Connection attempt)</option>
                      <option value="REJ">REJ (Rejected)</option>
                      <option value="RSTO">RSTO (Reset)</option>
                      <option value="RSTR">RSTR (Reset)</option>
                      <option value="SH">SH (SYN flood)</option>
                      <option value="S1">S1</option>
                      <option value="S2">S2</option>
                      <option value="S3">S3</option>
                      <option value="OTH">OTH (Other)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Source Bytes
                    </label>
                    <input
                      type="number"
                      value={singleTraffic.src_bytes}
                      onChange={(e) => handleInputChange('src_bytes', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Destination Bytes
                    </label>
                    <input
                      type="number"
                      value={singleTraffic.dst_bytes}
                      onChange={(e) => handleInputChange('dst_bytes', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Connection Count
                    </label>
                    <input
                      type="number"
                      value={singleTraffic.count}
                      onChange={(e) => handleInputChange('count', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Service Count
                    </label>
                    <input
                      type="number"
                      value={singleTraffic.srv_count}
                      onChange={(e) => handleInputChange('srv_count', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleSinglePrediction}
                disabled={loading}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white py-3 px-4 rounded flex items-center justify-center gap-2 transition-colors duration-200"
              >
                {loading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
                {loading ? 'Analyzing...' : 'Run Prediction'}
              </button>
            </div>
          ) : (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Batch Data Input
              </h3>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <label className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded cursor-pointer flex items-center justify-center gap-2 transition-colors duration-200">
                    <Upload className="h-4 w-4" />
                    Import JSON File
                    <input
                      type="file"
                      accept=".json"
                      onChange={importBatchData}
                      className="hidden"
                    />
                  </label>
                </div>
                
                <div className="bg-gray-800 rounded p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">
                      Batch Data ({batchData.length} records)
                    </span>
                    {batchData.length > 0 && (
                      <button
                        onClick={() => setBatchData([])}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-40 overflow-y-auto">
                    {batchData.length > 0 ? (
                      <pre className="text-xs text-gray-300">
                        {JSON.stringify(batchData.slice(0, 3), null, 2)}
                        {batchData.length > 3 && '\\n... and ' + (batchData.length - 3) + ' more records'}
                      </pre>
                    ) : (
                      <p className="text-gray-500 text-center py-4">
                        No batch data loaded
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <button
                onClick={handleBatchPrediction}
                disabled={loading || batchData.length === 0}
                className="w-full mt-6 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white py-3 px-4 rounded flex items-center justify-center gap-2 transition-colors duration-200"
              >
                {loading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
                {loading ? 'Processing...' : `Run Batch Prediction (${batchData.length})`}
              </button>
            </div>
          )}
        </div>

        {/* Results Panel */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Activity className="h-5 w-5 mr-2" />
            Prediction Results
          </h3>
          
          {predictions.length > 0 ? (
            <div className="space-y-4">
              {predictions.map((prediction, index) => (
                <div
                  key={index}
                  className={`p-4 rounded border-l-4 ${
                    prediction.prediction === 1
                      ? 'border-red-500 bg-red-900 bg-opacity-20'
                      : 'border-green-500 bg-green-900 bg-opacity-20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      {prediction.prediction === 1 ? (
                        <XCircle className="h-6 w-6 text-red-400" />
                      ) : (
                        <CheckCircle className="h-6 w-6 text-green-400" />
                      )}
                      
                      <div>
                        <h4 className={`font-medium ${
                          prediction.prediction === 1 ? 'text-red-300' : 'text-green-300'
                        }`}>
                          {prediction.label}
                          {prediction.type === 'batch' && (
                            <span className="text-sm text-gray-400 ml-2">
                              (Record #{prediction.index})
                            </span>
                          )}
                        </h4>
                        <p className="text-sm text-gray-300">
                          Probability: {(prediction.probability * 100).toFixed(1)}% | 
                          Confidence: {(prediction.confidence * 100).toFixed(1)}%
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(prediction.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <details className="mt-3">
                    <summary className="text-sm text-blue-400 cursor-pointer hover:text-blue-300">
                      View Input Data
                    </summary>
                    <div className="mt-2 p-2 bg-gray-800 rounded text-xs">
                      <pre className="text-gray-300">
                        {JSON.stringify(prediction.input_data, null, 2)}
                      </pre>
                    </div>
                  </details>
                </div>
              ))}
              
              {predictionMode === 'batch' && predictions.length > 0 && (
                <div className="mt-6 p-4 bg-gray-800 rounded">
                  <h4 className="font-medium text-white mb-2">Batch Summary</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Total Records:</span>
                      <span className="text-white ml-2">{predictions.length}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Attacks Detected:</span>
                      <span className="text-red-400 ml-2">
                        {predictions.filter(p => p.prediction === 1).length}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Normal Traffic:</span>
                      <span className="text-green-400 ml-2">
                        {predictions.filter(p => p.prediction === 0).length}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">Attack Rate:</span>
                      <span className="text-yellow-400 ml-2">
                        {((predictions.filter(p => p.prediction === 1).length / predictions.length) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Brain className="h-16 w-16 mx-auto mb-4 text-gray-600" />
              <h4 className="text-lg font-medium text-gray-400 mb-2">No Predictions Yet</h4>
              <p className="text-gray-500">
                Configure network traffic parameters and run prediction to see results
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PredictionPanel;