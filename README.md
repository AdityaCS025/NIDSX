# Network Intrusion Detection System (NIDS)

A comprehensive Machine Learning-based Network Intrusion Detection System built with TensorFlow and React. This system provides real-time network traffic analysis, threat detection, and an intuitive web-based dashboard for cybersecurity monitoring.

## 🎯 Features

### Backend (Python + TensorFlow)
- **Deep Learning Model**: Neural network trained on NSL-KDD dataset for network traffic classification
- **Real-time Packet Analysis**: Live network packet capture and analysis using Scapy
- **RESTful API**: FastAPI-based endpoints for predictions, training, and alerts
- **Feature Engineering**: Comprehensive network traffic feature extraction and preprocessing
- **WebSocket Support**: Real-time alerts and status updates

### Frontend (React Dashboard)
- **Real-time Dashboard**: Live statistics and network traffic visualization
- **Interactive Alerts Panel**: Security alerts management and filtering
- **Prediction Interface**: Test ML model with custom network traffic data
- **Training Panel**: Configure and monitor model training processes
- **Responsive Design**: Mobile-friendly interface with dark theme

## 🏗️ Architecture

```
NIDS/
├── backend/                 # Python backend
│   ├── src/
│   │   ├── data_processor.py    # Data loading and preprocessing
│   │   ├── nids_model.py       # TensorFlow model implementation
│   │   ├── api.py             # FastAPI web server
│   │   └── packet_analyzer.py  # Real-time packet capture
│   ├── data/                # Dataset and preprocessors
│   ├── models/              # Trained ML models
│   ├── logs/                # Application logs
│   └── requirements.txt     # Python dependencies
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API and WebSocket services
│   │   └── hooks/          # Custom React hooks
│   └── package.json        # Node.js dependencies
├── config/                 # Configuration files
└── README.md              # This file
```

## 🚀 Quick Start

### Prerequisites
- Python 3.8+ 
- Node.js 16+
- npm or yarn
- Windows/Linux/macOS

### 1. Clone Repository
```bash
git clone <repository-url>
cd NIDSX
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\\Scripts\\activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
cd src
python api.py
```

The backend API will be available at `http://localhost:8000`

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

The frontend dashboard will be available at `http://localhost:3000`

## 📊 Dataset

The system uses the **NSL-KDD dataset** for training, which is automatically downloaded when needed. The dataset includes:

- **Training Data**: ~125,000 network connection records
- **Testing Data**: ~22,500 network connection records
- **Features**: 41 network traffic features (duration, protocol, service, flags, etc.)
- **Labels**: Binary classification (Normal vs Attack)

### Dataset Features
- Connection duration and byte counts
- Protocol type (TCP, UDP, ICMP)
- Network service (HTTP, FTP, SSH, etc.)
- Connection flags and status
- Statistical traffic features

## 🤖 Machine Learning Model

### Model Architecture
The system supports three neural network architectures:

1. **Simple Model** (Fast Training)
   - 2 hidden layers (64, 32 neurons)
   - Basic performance, quick training

2. **Deep Model** (Recommended)
   - 3 hidden layers (128, 64, 32 neurons)
   - Batch normalization and dropout
   - Balanced performance and speed

3. **Advanced Model** (Best Performance)
   - 4+ layers with residual connections
   - Highest accuracy, longer training time

### Training Process
1. **Data Preprocessing**: Feature scaling and categorical encoding
2. **Model Training**: Deep neural network with early stopping
3. **Validation**: Cross-validation and performance metrics
4. **Model Saving**: Serialized model for deployment

## 🌐 API Endpoints

### Core Endpoints
- `GET /health` - System health check
- `GET /statistics` - System statistics
- `POST /predict` - Single traffic prediction
- `POST /predict/batch` - Batch predictions
- `GET /alerts` - Retrieve security alerts
- `DELETE /alerts` - Clear all alerts
- `POST /train` - Start model training
- `GET /model/info` - Model information

### WebSocket
- `WS /ws` - Real-time alerts and updates

## 🎛️ Usage Examples

### 1. Train the Model
```bash
# Via API
curl -X POST "http://localhost:8000/train" \\
     -H "Content-Type: application/json" \\
     -d '{"epochs": 50, "batch_size": 32, "model_type": "deep"}'

# Via Dashboard
# Navigate to Training panel and configure parameters
```

### 2. Make Predictions
```bash
# Single prediction
curl -X POST "http://localhost:8000/predict" \\
     -H "Content-Type: application/json" \\
     -d '{
       "traffic_data": {
         "duration": 0.1,
         "protocol_type": "tcp",
         "service": "http",
         "flag": "SF",
         "src_bytes": 1024,
         "dst_bytes": 2048
       },
       "threshold": 0.5
     }'
```

### 3. Real-time Packet Capture
```python
from packet_analyzer import PacketAnalyzer

# Initialize analyzer
analyzer = PacketAnalyzer()

# Start monitoring (requires admin privileges)
analyzer.start_monitoring(filter_expression="tcp port 80")
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the backend directory:

```env
# API Configuration
API_HOST=0.0.0.0
API_PORT=8000
DEBUG=true

# Model Configuration  
MODEL_PATH=models/nids_model.h5
DATA_PATH=data/
LOG_LEVEL=INFO

# Security
API_SECRET_KEY=your-secret-key-here
CORS_ORIGINS=["http://localhost:3000"]
```

### Network Interface Configuration
For packet capture functionality:
- **Windows**: Run as Administrator
- **Linux**: Run with sudo or configure capabilities
- **macOS**: Run with sudo

## 📈 Performance Metrics

The system provides comprehensive performance monitoring:

### Model Metrics
- **Accuracy**: Overall prediction accuracy
- **Precision**: True positives / (True positives + False positives)  
- **Recall**: True positives / (True positives + False negatives)
- **F1-Score**: Harmonic mean of precision and recall
- **AUC-ROC**: Area under the ROC curve

### System Metrics
- **Total Predictions**: Number of traffic samples analyzed
- **Attack Detection Rate**: Percentage of malicious traffic detected
- **False Positive Rate**: Legitimate traffic incorrectly flagged
- **Response Time**: Average prediction latency

## 🛡️ Security Considerations

### Network Monitoring
- Packet capture requires elevated privileges
- Monitor only authorized network interfaces  
- Respect privacy and legal requirements
- Implement proper access controls

### Model Security
- Protect trained models from unauthorized access
- Validate input data to prevent injection attacks
- Regular model retraining with updated threat data
- Monitor for adversarial attacks

## 🧪 Testing

### Backend Tests
```bash
cd backend
python -m pytest tests/ -v
```

### Frontend Tests  
```bash
cd frontend
npm test
```

### Integration Tests
```bash
# Start backend and frontend
# Run end-to-end tests
npm run test:e2e
```

## 🚀 Deployment

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build individual containers
docker build -t nids-backend ./backend
docker build -t nids-frontend ./frontend
```

### Production Deployment
1. **Backend**: Deploy with Gunicorn/uWSGI behind Nginx
2. **Frontend**: Build static files and serve with Nginx
3. **Database**: Use PostgreSQL for production data storage
4. **Monitoring**: Implement logging, metrics, and alerts

## 🔍 Troubleshooting

### Common Issues

**Model Training Fails**
- Ensure sufficient memory (8GB+ recommended)
- Check dataset availability and format
- Verify TensorFlow installation

**Packet Capture Not Working**
- Run with administrator/root privileges
- Check network interface availability
- Verify Scapy installation

**API Connection Issues**
- Check firewall settings
- Verify correct ports (8000, 3000)
- Check CORS configuration

**Frontend Build Errors**
- Clear node_modules and reinstall
- Check Node.js version compatibility
- Update npm/yarn to latest version

## 📚 Learning Resources

### Machine Learning
- [TensorFlow Documentation](https://www.tensorflow.org/learn)
- [Scikit-learn User Guide](https://scikit-learn.org/stable/user_guide.html)
- [NSL-KDD Dataset Details](https://www.unb.ca/cic/datasets/nsl.html)

### Network Security
- [Network Security Monitoring](https://www.sans.org/network-security/)
- [Intrusion Detection Systems](https://www.nist.gov/publications/guide-intrusion-detection-and-prevention-systems-idps)
- [Scapy Documentation](https://scapy.readthedocs.io/en/latest/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines
- Follow PEP 8 for Python code
- Use ESLint/Prettier for JavaScript code
- Add tests for new features
- Update documentation as needed

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **NSL-KDD Dataset**: University of New Brunswick
- **TensorFlow Team**: Google Brain
- **React Team**: Facebook
- **FastAPI**: Sebastián Ramirez
- **Scapy Community**: Philippe Biondi

## 📞 Support

For questions, issues, or contributions:

- **Issues**: [GitHub Issues](https://github.com/your-repo/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-repo/discussions)
- **Email**: your-email@example.com

---

**⚠️ Disclaimer**: This system is for educational and research purposes. Ensure compliance with local laws and regulations when monitoring network traffic. Always obtain proper authorization before deploying in production environments.