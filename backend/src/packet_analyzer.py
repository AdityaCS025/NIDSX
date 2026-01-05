"""
Real-time packet capture and analysis for Network Intrusion Detection System (NIDS)
Uses Scapy for packet sniffing and feature extraction for ML model predictions
"""

from scapy.all import sniff, get_if_list, IP, TCP, UDP, ICMP, Raw
import pandas as pd
import numpy as np
import threading
import time
import logging
import json
import requests
from datetime import datetime
from typing import Dict, List, Any, Optional, Callable
from collections import defaultdict, deque
import socket
import struct

# Import our custom modules
from nids_model import NIDSModel
from data_processor import NIDSDataProcessor

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class PacketAnalyzer:
    """
    Real-time packet analyzer for network intrusion detection
    Captures packets, extracts features, and makes ML predictions
    """
    
    def __init__(self, model: Optional[NIDSModel] = None, 
                 processor: Optional[NIDSDataProcessor] = None,
                 api_url: str = "http://localhost:8000",
                 interface: Optional[str] = None):
        """
        Initialize the packet analyzer
        
        Args:
            model: Trained NIDS model for predictions
            processor: Data processor for feature extraction
            api_url: API endpoint for sending predictions
            interface: Network interface to monitor (None for all)
        """
        self.model = model
        self.processor = processor
        self.api_url = api_url
        self.interface = interface
        
        # Packet analysis state
        self.is_running = False
        self.packet_count = 0
        self.suspicious_count = 0
        
        # Connection tracking
        self.connections = defaultdict(lambda: {
            'start_time': time.time(),
            'packet_count': 0,
            'bytes_sent': 0,
            'bytes_received': 0,
            'flags': set(),
            'last_activity': time.time()
        })
        
        # Recent packets for analysis
        self.recent_packets = deque(maxlen=1000)
        
        # Statistics
        self.stats = {
            'total_packets': 0,
            'tcp_packets': 0,
            'udp_packets': 0,
            'icmp_packets': 0,
            'other_packets': 0,
            'suspicious_packets': 0,
            'start_time': datetime.now()
        }
        
        # Callbacks for alerts
        self.alert_callbacks: List[Callable] = []
        
    def add_alert_callback(self, callback: Callable[[Dict], None]):
        """Add callback function for handling alerts"""
        self.alert_callbacks.append(callback)
    
    def extract_packet_features(self, packet) -> Dict[str, Any]:
        """
        Extract network features from a packet for ML analysis
        
        Args:
            packet: Scapy packet object
            
        Returns:
            Dictionary of extracted features
        """
        features = {
            'duration': 0.0,
            'protocol_type': 'other',
            'service': 'unknown',
            'flag': 'UNKNOWN',
            'src_bytes': 0,
            'dst_bytes': 0,
            'land': 0,
            'wrong_fragment': 0,
            'urgent': 0,
            'hot': 0,
            'num_failed_logins': 0,
            'logged_in': 0,
            'count': 1,
            'srv_count': 1,
        }
        
        try:
            # Basic packet info
            if hasattr(packet, 'len'):
                features['src_bytes'] = len(packet)
            
            # IP layer analysis
            if IP in packet:
                ip_layer = packet[IP]
                
                # Check for land attack (src == dst)
                if hasattr(ip_layer, 'src') and hasattr(ip_layer, 'dst'):
                    if ip_layer.src == ip_layer.dst:
                        features['land'] = 1
                
                # Fragment analysis
                if hasattr(ip_layer, 'frag'):
                    if ip_layer.frag & 0x1FFF:  # Fragment offset
                        features['wrong_fragment'] = 1
                
                # Protocol type
                protocol = ip_layer.proto
                if protocol == 6:  # TCP
                    features['protocol_type'] = 'tcp'
                elif protocol == 17:  # UDP
                    features['protocol_type'] = 'udp'
                elif protocol == 1:  # ICMP
                    features['protocol_type'] = 'icmp'
            
            # TCP layer analysis
            if TCP in packet:
                tcp_layer = packet[TCP]
                
                # Extract TCP flags
                flags = []
                if tcp_layer.flags & 0x01:  # FIN
                    flags.append('F')
                if tcp_layer.flags & 0x02:  # SYN
                    flags.append('S')
                if tcp_layer.flags & 0x04:  # RST
                    flags.append('R')
                if tcp_layer.flags & 0x08:  # PSH
                    flags.append('P')
                if tcp_layer.flags & 0x10:  # ACK
                    flags.append('A')
                if tcp_layer.flags & 0x20:  # URG
                    flags.append('U')
                    features['urgent'] = 1
                
                # Determine connection flag
                if 'S' in flags and 'A' not in flags:
                    features['flag'] = 'S0'  # SYN only
                elif 'S' in flags and 'A' in flags and 'F' not in flags:
                    features['flag'] = 'SF'  # Normal connection
                elif 'R' in flags:
                    features['flag'] = 'REJ' if 'S' in flags else 'RSTR'
                else:
                    features['flag'] = 'OTH'
                
                # Service detection based on port
                dst_port = tcp_layer.dport
                features['service'] = self._detect_service(dst_port, 'tcp')
                
                # Connection tracking
                src_ip = packet[IP].src if IP in packet else 'unknown'
                dst_ip = packet[IP].dst if IP in packet else 'unknown'
                connection_key = f"{src_ip}:{tcp_layer.sport}-{dst_ip}:{dst_port}"
                
                if connection_key in self.connections:
                    conn = self.connections[connection_key]
                    features['duration'] = time.time() - conn['start_time']
                    features['count'] = conn['packet_count'] + 1
                    conn['packet_count'] += 1
                    conn['last_activity'] = time.time()
                    conn['flags'].update(flags)
                else:
                    self.connections[connection_key] = {
                        'start_time': time.time(),
                        'packet_count': 1,
                        'flags': set(flags),
                        'last_activity': time.time()
                    }
            
            # UDP layer analysis
            elif UDP in packet:
                udp_layer = packet[UDP]
                dst_port = udp_layer.dport
                features['service'] = self._detect_service(dst_port, 'udp')
                features['flag'] = 'SF'  # UDP doesn't have connection states
            
            # ICMP analysis
            elif ICMP in packet:
                features['service'] = 'icmp'
                features['flag'] = 'SF'
            
            # Payload analysis
            if Raw in packet:
                payload = packet[Raw].load
                features['dst_bytes'] = len(payload)
                
                # Simple heuristics for suspicious content
                suspicious_patterns = [
                    b'\\x90\\x90\\x90\\x90',  # NOP sled
                    b'/bin/sh',  # Shell commands
                    b'cmd.exe',  # Windows commands
                    b'SELECT * FROM',  # SQL injection
                    b'<script>',  # XSS attempts
                ]
                
                for pattern in suspicious_patterns:
                    if pattern in payload:
                        features['hot'] = 1
                        break
            
            # Calculate derived features
            features = self._calculate_connection_features(features)
            
        except Exception as e:
            logger.warning(f"Error extracting packet features: {e}")
        
        return features
    
    def _detect_service(self, port: int, protocol: str) -> str:
        """Detect service based on port and protocol"""
        common_services = {
            'tcp': {
                20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet',
                25: 'smtp', 53: 'dns', 80: 'http', 110: 'pop3',
                143: 'imap', 443: 'https', 993: 'imaps', 995: 'pop3s'
            },
            'udp': {
                53: 'dns', 67: 'dhcp', 68: 'dhcp', 123: 'ntp',
                161: 'snmp', 162: 'snmp', 514: 'syslog'
            }
        }
        
        services = common_services.get(protocol, {})
        return services.get(port, 'other')
    
    def _calculate_connection_features(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate connection-based features"""
        # Clean old connections (older than 2 minutes)
        current_time = time.time()
        old_connections = [
            key for key, conn in self.connections.items()
            if current_time - conn['last_activity'] > 120
        ]
        
        for key in old_connections:
            del self.connections[key]
        
        # Calculate service-related features
        service = features.get('service', 'unknown')
        srv_connections = [
            conn for conn in self.connections.values()
            if abs(current_time - conn['start_time']) < 2  # Last 2 seconds
        ]
        
        features['srv_count'] = len(srv_connections)
        
        return features
    
    def analyze_packet(self, packet):
        """
        Analyze a single packet and make prediction
        
        Args:
            packet: Scapy packet object
        """
        try:
            self.packet_count += 1
            self.stats['total_packets'] += 1
            
            # Update protocol statistics
            if TCP in packet:
                self.stats['tcp_packets'] += 1
            elif UDP in packet:
                self.stats['udp_packets'] += 1
            elif ICMP in packet:
                self.stats['icmp_packets'] += 1
            else:
                self.stats['other_packets'] += 1
            
            # Extract features
            features = self.extract_packet_features(packet)
            
            # Store packet info
            packet_info = {
                'timestamp': datetime.now().isoformat(),
                'src_ip': packet[IP].src if IP in packet else 'unknown',
                'dst_ip': packet[IP].dst if IP in packet else 'unknown',
                'protocol': features['protocol_type'],
                'service': features['service'],
                'size': features['src_bytes'],
                'features': features
            }
            
            self.recent_packets.append(packet_info)
            
            # Make prediction if model is available
            if self.model and self.processor:
                try:
                    processed_features = self.processor.preprocess_single_sample(features)
                    prediction = self.model.predict_single(processed_features)
                    
                    packet_info['prediction'] = prediction
                    
                    # Handle suspicious traffic
                    if prediction['prediction'] == 1:
                        self.suspicious_count += 1
                        self.stats['suspicious_packets'] += 1
                        
                        alert = {
                            'type': 'suspicious_packet',
                            'timestamp': packet_info['timestamp'],
                            'source_ip': packet_info['src_ip'],
                            'destination_ip': packet_info['dst_ip'],
                            'protocol': packet_info['protocol'],
                            'confidence': prediction['confidence'],
                            'probability': prediction['probability'],
                            'packet_info': packet_info
                        }
                        
                        # Call alert callbacks
                        for callback in self.alert_callbacks:
                            try:
                                callback(alert)
                            except Exception as e:
                                logger.error(f"Error in alert callback: {e}")
                        
                        # Send alert to API
                        self._send_alert_to_api(alert)
                        
                        logger.warning(f"Suspicious packet detected: {packet_info['src_ip']} -> {packet_info['dst_ip']} "
                                     f"(Confidence: {prediction['confidence']:.2f})")
                
                except Exception as e:
                    logger.error(f"Error making prediction: {e}")
            
            # Log progress
            if self.packet_count % 100 == 0:
                logger.info(f"Analyzed {self.packet_count} packets, {self.suspicious_count} suspicious")
                
        except Exception as e:
            logger.error(f"Error analyzing packet: {e}")
    
    def _send_alert_to_api(self, alert: Dict[str, Any]):
        """Send alert to the API server"""
        try:
            # Send prediction request to API
            traffic_data = alert['packet_info']['features']
            
            response = requests.post(
                f"{self.api_url}/predict",
                json={
                    "traffic_data": traffic_data,
                    "threshold": 0.5
                },
                timeout=5
            )
            
            if response.status_code == 200:
                logger.debug("Alert sent to API successfully")
            else:
                logger.warning(f"Failed to send alert to API: {response.status_code}")
                
        except Exception as e:
            logger.error(f"Error sending alert to API: {e}")
    
    def start_monitoring(self, filter_expression: str = "", packet_count: int = 0):
        """
        Start real-time packet monitoring
        
        Args:
            filter_expression: BPF filter expression (e.g., "tcp port 80")
            packet_count: Number of packets to capture (0 for infinite)
        """
        self.is_running = True
        logger.info(f"Starting packet monitoring on interface: {self.interface or 'all'}")
        logger.info(f"Filter: {filter_expression or 'none'}")
        
        try:
            # Start packet capture
            sniff(
                iface=self.interface,
                filter=filter_expression,
                prn=self.analyze_packet,
                count=packet_count,
                stop_filter=lambda x: not self.is_running
            )
        except Exception as e:
            logger.error(f"Error during packet capture: {e}")
        finally:
            self.is_running = False
            logger.info("Packet monitoring stopped")
    
    def stop_monitoring(self):
        """Stop packet monitoring"""
        self.is_running = False
        logger.info("Stopping packet monitoring...")
    
    def get_statistics(self) -> Dict[str, Any]:
        """Get monitoring statistics"""
        uptime = datetime.now() - self.stats['start_time']
        
        return {
            'uptime': str(uptime),
            'total_packets': self.stats['total_packets'],
            'tcp_packets': self.stats['tcp_packets'],
            'udp_packets': self.stats['udp_packets'],
            'icmp_packets': self.stats['icmp_packets'],
            'other_packets': self.stats['other_packets'],
            'suspicious_packets': self.stats['suspicious_packets'],
            'suspicious_rate': (self.stats['suspicious_packets'] / max(self.stats['total_packets'], 1)) * 100,
            'packets_per_second': self.stats['total_packets'] / max(uptime.total_seconds(), 1)
        }
    
    def get_recent_packets(self, limit: int = 50) -> List[Dict[str, Any]]:
        """Get recent packet information"""
        return list(self.recent_packets)[-limit:]

def list_network_interfaces() -> List[str]:
    """List available network interfaces"""
    try:
        interfaces = get_if_list()
        logger.info(f"Available network interfaces: {interfaces}")
        return interfaces
    except Exception as e:
        logger.error(f"Error listing network interfaces: {e}")
        return []

def main():
    """Main function for testing packet capture"""
    
    def alert_handler(alert):
        """Handle security alerts"""
        print(f"\\n🚨 SECURITY ALERT 🚨")
        print(f"Time: {alert['timestamp']}")
        print(f"Source: {alert['source_ip']} -> {alert['destination_ip']}")
        print(f"Protocol: {alert['protocol']}")
        print(f"Confidence: {alert['confidence']:.2f}")
        print("-" * 50)
    
    # List available interfaces
    interfaces = list_network_interfaces()
    print(f"Available interfaces: {interfaces}")
    
    # Create packet analyzer
    analyzer = PacketAnalyzer(interface=None)  # Monitor all interfaces
    analyzer.add_alert_callback(alert_handler)
    
    try:
        print("Starting packet capture... Press Ctrl+C to stop")
        
        # Start monitoring in a separate thread
        monitor_thread = threading.Thread(
            target=analyzer.start_monitoring,
            args=("",),  # No filter - capture all traffic
            daemon=True
        )
        monitor_thread.start()
        
        # Print statistics periodically
        while analyzer.is_running:
            time.sleep(10)
            stats = analyzer.get_statistics()
            print(f"\\nStatistics: {stats['total_packets']} packets, "
                  f"{stats['suspicious_packets']} suspicious "
                  f"({stats['suspicious_rate']:.1f}%)")
            
    except KeyboardInterrupt:
        print("\\nStopping packet capture...")
        analyzer.stop_monitoring()
        
        # Final statistics
        final_stats = analyzer.get_statistics()
        print(f"\\nFinal Statistics:")
        for key, value in final_stats.items():
            print(f"  {key}: {value}")

if __name__ == "__main__":
    main()