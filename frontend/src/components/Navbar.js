import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Shield, 
  AlertTriangle, 
  Activity, 
  Brain, 
  Menu, 
  X,
  Wifi,
  WifiOff
} from 'lucide-react';

const Navbar = ({ systemStatus }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: Activity },
    { path: '/alerts', label: 'Alerts', icon: AlertTriangle },
    { path: '/predict', label: 'Prediction', icon: Brain },
    { path: '/train', label: 'Training', icon: Shield },
  ];

  const getStatusIcon = () => {
    if (!systemStatus.api_connected) {
      return <WifiOff className="h-5 w-5 text-red-400" />;
    }
    if (systemStatus.model_loaded && systemStatus.processor_loaded) {
      return <Wifi className="h-5 w-5 text-green-400" />;
    }
    return <Wifi className="h-5 w-5 text-yellow-400" />;
  };

  const getStatusText = () => {
    if (!systemStatus.api_connected) return 'Disconnected';
    if (systemStatus.model_loaded && systemStatus.processor_loaded) return 'Online';
    return 'Initializing';
  };

  return (
    <nav className="bg-gray-800 border-b border-gray-700 fixed w-full z-50 top-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              <Shield className="h-8 w-8 text-blue-500" />
              <span className="ml-2 text-xl font-bold text-white">NIDS Dashboard</span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 mr-2" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* System Status */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {getStatusIcon()}
              <span className={`text-sm font-medium ${
                systemStatus.api_connected 
                  ? (systemStatus.model_loaded && systemStatus.processor_loaded ? 'text-green-400' : 'text-yellow-400')
                  : 'text-red-400'
              }`}>
                {getStatusText()}
              </span>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-gray-800 border-t border-gray-700">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Icon className="h-5 w-5 mr-3" />
                  {item.label}
                </Link>
              );
            })}
            
            {/* Mobile Status */}
            <div className="flex items-center px-3 py-2 space-x-2 border-t border-gray-700 mt-2 pt-2">
              {getStatusIcon()}
              <span className={`text-sm font-medium ${
                systemStatus.api_connected 
                  ? (systemStatus.model_loaded && systemStatus.processor_loaded ? 'text-green-400' : 'text-yellow-400')
                  : 'text-red-400'
              }`}>
                System: {getStatusText()}
              </span>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;