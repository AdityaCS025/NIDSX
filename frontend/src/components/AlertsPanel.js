import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  Filter, 
  Download, 
  RefreshCw,
  Clock,
  Shield,
  Activity,
  Search
} from 'lucide-react';
import { ApiService } from '../services/api';
import { toast } from 'react-hot-toast';

const AlertsPanel = ({ alerts, onAlertsUpdate }) => {
  const [filteredAlerts, setFilteredAlerts] = useState(alerts);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    severity: 'all',
    timeRange: 'all',
    searchTerm: ''
  });

  useEffect(() => {
    applyFilters();
  }, [alerts, filters]);

  const applyFilters = () => {
    let filtered = [...alerts];

    // Severity filter
    if (filters.severity !== 'all') {
      filtered = filtered.filter(alert => alert.severity === filters.severity);
    }

    // Time range filter
    if (filters.timeRange !== 'all') {
      const now = new Date();
      let cutoffTime;
      
      switch (filters.timeRange) {
        case '1h':
          cutoffTime = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case '24h':
          cutoffTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          cutoffTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        default:
          cutoffTime = null;
      }
      
      if (cutoffTime) {
        filtered = filtered.filter(alert => 
          new Date(alert.timestamp) > cutoffTime
        );
      }
    }

    // Search filter
    if (filters.searchTerm) {
      const searchTerm = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(alert =>
        (alert.threat_type || '').toLowerCase().includes(searchTerm) ||
        (alert.source_ip || '').toLowerCase().includes(searchTerm) ||
        (alert.destination_ip || '').toLowerCase().includes(searchTerm) ||
        (alert.protocol || '').toLowerCase().includes(searchTerm)
      );
    }

    setFilteredAlerts(filtered);
  };

  const refreshAlerts = async () => {
    setLoading(true);
    try {
      const newAlerts = await ApiService.getAlerts(100);
      onAlertsUpdate(newAlerts);
      toast.success('Alerts refreshed successfully');
    } catch (error) {
      toast.error('Failed to refresh alerts: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const clearAllAlerts = async () => {
    if (!window.confirm('Are you sure you want to clear all alerts? This action cannot be undone.')) {
      return;
    }

    setLoading(true);
    try {
      await ApiService.clearAlerts();
      onAlertsUpdate([]);
      toast.success('All alerts cleared');
    } catch (error) {
      toast.error('Failed to clear alerts: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const exportAlerts = () => {
    try {
      const data = JSON.stringify(filteredAlerts, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nids-alerts-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Alerts exported successfully');
    } catch (error) {
      toast.error('Failed to export alerts');
    }
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'text-red-400 bg-red-900';
      case 'medium': return 'text-yellow-400 bg-yellow-900';
      case 'low': return 'text-blue-400 bg-blue-900';
      default: return 'text-gray-400 bg-gray-900';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      case 'medium': return <Shield className="h-4 w-4" />;
      case 'low': return <Activity className="h-4 w-4" />;
      default: return <AlertTriangle className="h-4 w-4" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Security Alerts</h1>
          <p className="text-gray-400 mt-1">
            {filteredAlerts.length} of {alerts.length} alerts
          </p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={refreshAlerts}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors duration-200"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          
          <button
            onClick={exportAlerts}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors duration-200"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          
          <button
            onClick={clearAllAlerts}
            disabled={loading || alerts.length === 0}
            className="bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors duration-200"
          >
            <Trash2 className="h-4 w-4" />
            Clear All
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search alerts..."
                value={filters.searchTerm}
                onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Severity Filter */}
          <div>
            <select
              value={filters.severity}
              onChange={(e) => setFilters(prev => ({ ...prev, severity: e.target.value }))}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Severities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Time Range Filter */}
          <div>
            <select
              value={filters.timeRange}
              onChange={(e) => setFilters(prev => ({ ...prev, timeRange: e.target.value }))}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Time</option>
              <option value="1h">Last Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-500" />
            <p className="text-gray-400">Loading alerts...</p>
          </div>
        ) : filteredAlerts.length > 0 ? (
          <div className="divide-y divide-gray-700">
            {filteredAlerts.map((alert, index) => (
              <div key={alert.id || index} className="p-4 hover:bg-gray-750 transition-colors duration-200">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className={`p-2 rounded ${getSeverityColor(alert.severity)}`}>
                      {getSeverityIcon(alert.severity)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-white font-medium">
                          {alert.threat_type || 'Network Attack'}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded uppercase font-medium ${getSeverityColor(alert.severity)}`}>
                          {alert.severity || 'unknown'}
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        {alert.source_ip && alert.destination_ip && (
                          <p className="text-sm text-gray-300">
                            <span className="font-medium">Connection:</span> {alert.source_ip} → {alert.destination_ip}
                          </p>
                        )}
                        
                        {alert.protocol && (
                          <p className="text-sm text-gray-300">
                            <span className="font-medium">Protocol:</span> {alert.protocol.toUpperCase()}
                          </p>
                        )}
                        
                        {alert.confidence && (
                          <p className="text-sm text-gray-300">
                            <span className="font-medium">Confidence:</span> {(alert.confidence * 100).toFixed(1)}%
                          </p>
                        )}
                        
                        {alert.details && Object.keys(alert.details).length > 0 && (
                          <details className="mt-2">
                            <summary className="text-sm text-blue-400 cursor-pointer hover:text-blue-300">
                              View Details
                            </summary>
                            <div className="mt-2 p-2 bg-gray-800 rounded text-xs">
                              <pre className="text-gray-300 whitespace-pre-wrap">
                                {JSON.stringify(alert.details, null, 2)}
                              </pre>
                            </div>
                          </details>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-right ml-4">
                    <div className="flex items-center text-sm text-gray-400 mb-1">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(alert.timestamp).toLocaleTimeString()}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(alert.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center">
            <Shield className="h-16 w-16 mx-auto mb-4 text-gray-600" />
            <h3 className="text-lg font-medium text-gray-400 mb-2">No alerts found</h3>
            <p className="text-gray-500">
              {filters.severity !== 'all' || filters.timeRange !== 'all' || filters.searchTerm
                ? 'No alerts match your current filters'
                : 'No security alerts have been detected'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;