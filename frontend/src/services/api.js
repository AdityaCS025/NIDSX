import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export class ApiService {
  /**
   * Check API health status
   */
  static async checkHealth() {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      throw new Error(`Health check failed: ${error.message}`);
    }
  }

  /**
   * Get system statistics
   */
  static async getStatistics() {
    try {
      const response = await api.get('/statistics');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get statistics: ${error.message}`);
    }
  }

  /**
   * Get alerts
   */
  static async getAlerts(limit = 50, severity = null) {
    try {
      const params = { limit };
      if (severity) params.severity = severity;
      
      const response = await api.get('/alerts', { params });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get alerts: ${error.message}`);
    }
  }

  /**
   * Clear all alerts
   */
  static async clearAlerts() {
    try {
      const response = await api.delete('/alerts');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to clear alerts: ${error.message}`);
    }
  }

  /**
   * Make a single prediction
   */
  static async predictSingle(trafficData, threshold = 0.5) {
    try {
      const response = await api.post('/predict', {
        traffic_data: trafficData,
        threshold: threshold
      });
      return response.data;
    } catch (error) {
      throw new Error(`Prediction failed: ${error.message}`);
    }
  }

  /**
   * Make batch predictions
   */
  static async predictBatch(trafficBatch, threshold = 0.5) {
    try {
      const response = await api.post('/predict/batch', {
        traffic_batch: trafficBatch,
        threshold: threshold
      });
      return response.data;
    } catch (error) {
      throw new Error(`Batch prediction failed: ${error.message}`);
    }
  }

  /**
   * Train model
   */
  static async trainModel(epochs = 50, batchSize = 32, modelType = 'deep') {
    try {
      const response = await api.post('/train', {
        epochs: epochs,
        batch_size: batchSize,
        model_type: modelType
      });
      return response.data;
    } catch (error) {
      throw new Error(`Training failed: ${error.message}`);
    }
  }

  /**
   * Get model information
   */
  static async getModelInfo() {
    try {
      const response = await api.get('/model/info');
      return response.data;
    } catch (error) {
      throw new Error(`Failed to get model info: ${error.message}`);
    }
  }

  /**
   * Generate sample network traffic data for testing
   */
  static generateSampleTraffic() {
    const protocols = ['tcp', 'udp', 'icmp'];
    const services = ['http', 'https', 'ftp', 'ssh', 'telnet', 'smtp', 'dns'];
    const flags = ['SF', 'S0', 'REJ', 'RSTR', 'SH', 'OTH'];

    return {
      duration: Math.random() * 100,
      protocol_type: protocols[Math.floor(Math.random() * protocols.length)],
      service: services[Math.floor(Math.random() * services.length)],
      flag: flags[Math.floor(Math.random() * flags.length)],
      src_bytes: Math.floor(Math.random() * 10000),
      dst_bytes: Math.floor(Math.random() * 10000),
      land: Math.random() > 0.95 ? 1 : 0,
      wrong_fragment: Math.floor(Math.random() * 5),
      urgent: Math.floor(Math.random() * 3),
      hot: Math.floor(Math.random() * 10),
      num_failed_logins: Math.floor(Math.random() * 5),
      logged_in: Math.random() > 0.5 ? 1 : 0,
      count: Math.floor(Math.random() * 100) + 1,
      srv_count: Math.floor(Math.random() * 50) + 1,
    };
  }

  /**
   * Generate multiple sample traffic records
   */
  static generateSampleBatch(count = 10) {
    return Array.from({ length: count }, () => this.generateSampleTraffic());
  }
}

export default api;