import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Shield, 
  TrendingUp,
  Clock,
  Eye,
  Target,
  Server
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

const Dashboard = ({ statistics, alerts, systemStatus }) => {
  const [trafficData, setTrafficData] = useState([]);
  const [alertTrends, setAlertTrends] = useState([]);
  const [protocolData, setProtocolData] = useState([]);

  useEffect(() => {
    // Generate sample traffic data for visualization
    const generateTrafficData = () => {
      const data = [];
      const now = new Date();
      
      for (let i = 23; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 60 * 60 * 1000);
        data.push({
          time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          normal: Math.floor(Math.random() * 1000) + 500,
          attacks: Math.floor(Math.random() * 100) + 10,
          total: 0
        });
      }
      
      data.forEach(item => {
        item.total = item.normal + item.attacks;
      });
      
      return data;
    };

    // Generate alert trend data
    const generateAlertTrends = () => {
      const data = [];
      const now = new Date();
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        data.push({
          date: date.toLocaleDateString([], { month: 'short', day: 'numeric' }),
          high: Math.floor(Math.random() * 20) + 5,
          medium: Math.floor(Math.random() * 40) + 10,
          low: Math.floor(Math.random() * 60) + 20
        });
      }
      
      return data;
    };

    // Generate protocol distribution data
    const generateProtocolData = () => [
      { name: 'TCP', value: 65, color: '#3b82f6' },
      { name: 'UDP', value: 25, color: '#10b981' },
      { name: 'ICMP', value: 8, color: '#f59e0b' },
      { name: 'Other', value: 2, color: '#ef4444' }
    ];

    setTrafficData(generateTrafficData());
    setAlertTrends(generateAlertTrends());
    setProtocolData(generateProtocolData());

    // Update data every 30 seconds
    const interval = setInterval(() => {
      setTrafficData(generateTrafficData());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const MetricCard = ({ title, value, icon: Icon, color, change, description }) => (
    <div className="metric-card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
          {change && (
            <p className="text-sm text-gray-500 mt-1">{change}</p>
          )}
          {description && (
            <p className="text-xs text-gray-500 mt-1">{description}</p>
          )}
        </div>
        <div className={`p-3 rounded-full ${color.includes('red') ? 'bg-red-900' : color.includes('green') ? 'bg-green-900' : color.includes('yellow') ? 'bg-yellow-900' : 'bg-blue-900'}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );

  const SystemStatusCard = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <Server className="h-5 w-5 mr-2" />
        System Status
      </h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-gray-400">API Connection</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            systemStatus.api_connected ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
          }`}>
            {systemStatus.api_connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-400">ML Model</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            systemStatus.model_loaded ? 'bg-green-900 text-green-200' : 'bg-yellow-900 text-yellow-200'
          }`}>
            {systemStatus.model_loaded ? 'Loaded' : 'Not Loaded'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-gray-400">Data Processor</span>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            systemStatus.processor_loaded ? 'bg-green-900 text-green-200' : 'bg-yellow-900 text-yellow-200'
          }`}>
            {systemStatus.processor_loaded ? 'Ready' : 'Not Ready'}
          </span>
        </div>
      </div>
    </div>
  );

  const RecentAlertsCard = () => (
    <div className="card p-6">
      <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
        <AlertTriangle className="h-5 w-5 mr-2" />
        Recent Alerts
      </h3>
      <div className="space-y-3 max-h-64 overflow-y-auto">
        {alerts.length > 0 ? (
          alerts.map((alert, index) => (
            <div key={index} className={`p-3 rounded border-l-4 ${
              alert.severity === 'high' ? 'border-red-500 bg-red-900 bg-opacity-20' :
              alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-900 bg-opacity-20' :
              'border-blue-500 bg-blue-900 bg-opacity-20'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-medium text-white">{alert.threat_type || 'Network Attack'}</span>
                <span className="text-xs text-gray-400">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-sm text-gray-300 mt-1">
                Confidence: {((alert.confidence || 0) * 100).toFixed(1)}%
              </p>
            </div>
          ))
        ) : (
          <div className="text-center text-gray-400 py-8">
            <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No recent alerts</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">NIDS Dashboard</h1>
          <p className="text-gray-400 mt-1">Network Intrusion Detection System Overview</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-400">Last Updated</p>
          <p className="text-white font-medium">{new Date().toLocaleString()}</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Predictions"
          value={statistics.total_predictions?.toLocaleString() || '0'}
          icon={Activity}
          color="text-blue-400"
          description="All network traffic analyzed"
        />
        <MetricCard
          title="Attacks Detected"
          value={statistics.attacks_detected?.toLocaleString() || '0'}
          icon={AlertTriangle}
          color="text-red-400"
          change={`${(statistics.attack_rate || 0).toFixed(1)}% of traffic`}
          description="Malicious activities identified"
        />
        <MetricCard
          title="Normal Traffic"
          value={statistics.normal_traffic?.toLocaleString() || '0'}
          icon={Shield}
          color="text-green-400"
          change={`${(100 - (statistics.attack_rate || 0)).toFixed(1)}% of traffic`}
          description="Legitimate network activity"
        />
        <MetricCard
          title="System Uptime"
          value={statistics.uptime || '0:00:00'}
          icon={Clock}
          color="text-yellow-400"
          description="Time since system start"
        />
      </div>

      {/* Charts and Status Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Traffic Over Time Chart */}
        <div className="lg:col-span-2 chart-container">
          <h3 className="text-lg font-semibold text-white mb-4">Network Traffic (24 Hours)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={trafficData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '6px',
                  color: '#f3f4f6'
                }} 
              />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="attacks" 
                stackId="1" 
                stroke="#ef4444" 
                fill="#ef4444" 
                fillOpacity={0.6}
                name="Attacks"
              />
              <Area 
                type="monotone" 
                dataKey="normal" 
                stackId="1" 
                stroke="#10b981" 
                fill="#10b981" 
                fillOpacity={0.6}
                name="Normal"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* System Status */}
        <SystemStatusCard />
      </div>

      {/* Additional Charts and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alert Trends */}
        <div className="chart-container">
          <h3 className="text-lg font-semibold text-white mb-4">Alert Trends (7 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={alertTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '6px',
                  color: '#f3f4f6'
                }} 
              />
              <Legend />
              <Bar dataKey="high" stackId="a" fill="#ef4444" name="High Severity" />
              <Bar dataKey="medium" stackId="a" fill="#f59e0b" name="Medium Severity" />
              <Bar dataKey="low" stackId="a" fill="#3b82f6" name="Low Severity" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Protocol Distribution */}
        <div className="chart-container">
          <h3 className="text-lg font-semibold text-white mb-4">Protocol Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={protocolData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {protocolData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: '1px solid #374151',
                  borderRadius: '6px',
                  color: '#f3f4f6'
                }} 
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentAlertsCard />
        
        {/* Quick Actions */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Target className="h-5 w-5 mr-2" />
            Quick Actions
          </h3>
          <div className="space-y-3">
            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded transition-colors duration-200">
              Run Network Scan
            </button>
            <button className="w-full bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded transition-colors duration-200">
              Test Prediction
            </button>
            <button className="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-2 px-4 rounded transition-colors duration-200">
              View Full Report
            </button>
            <button className="w-full bg-purple-600 hover:bg-purple-700 text-white py-2 px-4 rounded transition-colors duration-200">
              Export Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;