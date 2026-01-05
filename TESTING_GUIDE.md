# NIDS Testing Guide

## Overview
This guide provides comprehensive test cases for your Network Intrusion Detection System (NIDS) to validate detection accuracy across different attack categories.

## Test Categories Created

### 1. DoS (Denial of Service) Attacks
**File:** `test_dos_attacks.json`
- **Neptune DoS**: SYN flood with 255 connections
- **Smurf ICMP Flood**: ICMP flood with high packet count
- **Ping of Death**: Oversized ICMP packets
- **Back DoS**: Web server DoS through malformed requests

### 2. Probe/Reconnaissance Attacks
**File:** `test_probe_attacks.json`
- **Port Scan (Satan)**: Systematic port scanning
- **IP Sweep (Saint)**: Network reconnaissance
- **Vulnerability Scan**: Advanced port scanning
- **Service Enumeration**: Service version probing

### 3. R2L (Remote-to-Local) Attacks
**File:** `test_r2l_attacks.json`
- **Password Guessing**: Brute force on telnet
- **FTP Brute Force**: Password attacks on FTP
- **PHF Attack**: CGI vulnerability exploitation
- **Warezclient**: Unauthorized file access
- **Multihop**: Connection through multiple hosts

### 4. U2R (User-to-Root) Attacks
**File:** `test_u2r_attacks.json`
- **Buffer Overflow**: Stack overflow exploitation
- **Rootkit Installation**: Privilege escalation
- **Perl Script Exploit**: Perl vulnerability exploitation
- **Local Privilege Escalation**: SUID binary exploitation

### 5. Normal/Legitimate Traffic
**File:** `test_normal_traffic.json`
- **HTTP Web Browsing**: Typical web sessions
- **SMTP Email**: Legitimate email transfer
- **FTP File Transfer**: Normal file downloads
- **DNS Queries**: Standard name resolution
- **SSH Sessions**: Legitimate remote login
- **HTTPS Browsing**: Encrypted web sessions

### 6. Mixed Batch Testing
**File:** `test_mixed_batch.json`
- Combined normal and attack traffic for performance testing
- 10 diverse samples for batch prediction validation

## Testing Instructions

### Method 1: Dashboard Testing (Recommended)
1. **Start your NIDS system:**
   ```bash
   python main.py
   ```

2. **Open Dashboard:** `http://localhost:3000`

3. **Single Prediction Testing:**
   - Go to "Prediction" tab
   - Select "Single Prediction" mode
   - Copy data from any test file
   - Paste values into form fields
   - Set threshold (0.5 recommended)
   - Click "Predict"

4. **Batch Testing:**
   - Select "Batch Prediction" mode
   - Upload any of the JSON test files
   - Click "Predict Batch"

### Method 2: API Testing
```bash
# Test single prediction
curl -X POST "http://localhost:8000/predict" \
-H "Content-Type: application/json" \
-d '{
  "traffic_data": {
    "duration": 0,
    "protocol_type": "tcp",
    "service": "private",
    "flag": "REJ",
    "src_bytes": 0,
    "dst_bytes": 0,
    "land": 0,
    "wrong_fragment": 0,
    "urgent": 0,
    "hot": 0,
    "num_failed_logins": 0,
    "logged_in": 0,
    "count": 255,
    "srv_count": 255
  },
  "threshold": 0.5
}'
```

### Method 3: Python Script Testing
```python
import requests
import json

# Load test data
with open('test_dos_attacks.json', 'r') as f:
    test_data = json.load(f)

# Test each scenario
for attack in test_data['test_scenarios']['categories']['dos_attacks']:
    response = requests.post(
        'http://localhost:8000/predict',
        json={
            'traffic_data': attack['data'],
            'threshold': 0.5
        }
    )
    result = response.json()
    print(f"{attack['name']}: {result['label']} (Probability: {result['probability']:.3f})")
```

## Expected Results

### Attack Detection Expectations:
- **DoS Attacks**: High probability (> 0.8)
- **Probe Attacks**: Medium to High probability (> 0.6)
- **R2L Attacks**: High probability (> 0.7)
- **U2R Attacks**: High probability (> 0.8)
- **Normal Traffic**: Low probability (< 0.3)

### Performance Metrics to Monitor:
- **Response Time**: < 100ms per prediction
- **Memory Usage**: Monitor during batch processing
- **Accuracy**: Compare predictions with expected results
- **False Positives**: Normal traffic classified as attacks
- **False Negatives**: Attacks classified as normal

## Validation Checklist

### ✅ Functional Testing
- [ ] All attack types detected correctly
- [ ] Normal traffic classified as benign
- [ ] Batch processing works efficiently
- [ ] WebSocket alerts triggered for attacks
- [ ] API endpoints respond correctly

### ✅ Performance Testing
- [ ] Single predictions under 100ms
- [ ] Batch of 10 samples under 500ms
- [ ] System stable under continuous load
- [ ] Memory usage remains stable

### ✅ Accuracy Testing
- [ ] DoS attacks > 90% detection rate
- [ ] Probe attacks > 85% detection rate
- [ ] R2L attacks > 80% detection rate
- [ ] U2R attacks > 85% detection rate
- [ ] Normal traffic < 5% false positive rate

## Troubleshooting

### Low Detection Rates:
1. Check if model is fully trained
2. Verify feature scaling is applied
3. Adjust threshold values
4. Retrain with more data if needed

### High False Positives:
1. Lower the threshold value
2. Review normal traffic patterns
3. Add more legitimate traffic to training data

### Performance Issues:
1. Monitor CPU/memory usage
2. Optimize batch size
3. Check for memory leaks
4. Consider model optimization

## Advanced Testing Scenarios

### Real-time Testing:
1. Use packet capture tools (Wireshark)
2. Generate live network traffic
3. Monitor real-time alerts
4. Validate WebSocket connections

### Stress Testing:
1. Send 100+ concurrent requests
2. Upload large batch files (1000+ samples)
3. Monitor system stability
4. Check resource utilization

### Edge Cases:
1. Invalid input data
2. Missing required fields
3. Extreme threshold values (0.0, 1.0)
4. Very large packet sizes

## Success Criteria

Your NIDS system is performing well if:
- ✅ Attack detection rate > 85%
- ✅ False positive rate < 10%
- ✅ Response time < 100ms
- ✅ System stable for 1+ hours
- ✅ WebSocket alerts working
- ✅ Dashboard responsive and accurate

Start with the mixed batch test to get an overall system assessment, then dive into specific attack categories for detailed validation.