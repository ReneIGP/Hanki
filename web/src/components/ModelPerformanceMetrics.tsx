import React from 'react';
import './ModelPerformanceMetrics.css';
/*--------------------------------------------------------------------------------------------------------------------------------*/
interface MetricCardProps {
  label: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral' | null; 
  trendValue?: string;
}

interface MainProps {
  activeSessions: number;
  modelsDeployed: number;
}
/*--------------------------------------------------------------------------------------------------------------------------------*/
const MetricCard: React.FC<MetricCardProps> = ({ label, value, trend, trendValue }) => {
  const getTrendIcon = () => {
    if (!trend) return null;
    if (trend === 'up') return '↑';
    if (trend === 'down') return '↓';
    return '→';
  };

  const getTrendColor = () => {
    if (!trend) return '';
    if (trend === 'up') return '#4CAF50';
    if (trend === 'down') return '#f44336';
    return '#666';
  };

  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
      {trend && trendValue && (
        <div className="metric-trend" style={{ color: getTrendColor() }}>
          <span className="trend-icon">{getTrendIcon()}</span>
          <span className="trend-value">{trendValue}</span>
        </div>
      )}
    </div>
  );
};

/*--------------------------------------------------------------------------------------------------------------------------------*/
//mock data
export default function ModelPerformanceMetrics({ activeSessions, modelsDeployed }: MainProps) {
  const metrics = [
    {
      label: 'Current Accuracy',
      value: '92.5%',
      trend: 'up' as const,
      trendValue: '+2.3% from last week'
    },
    {
      label: 'Total Predictions',
      value: '15,847',
      trend: 'up' as const,
      trendValue: '+1,234 today'
    },
    {
      label: 'Error Rate',
      value: '7.5%',
      trend: 'down' as const,
      trendValue: '-1.2% from last week'
    },
    {
      label: 'Avg Response Time',
      value: '124ms',
      trend: 'neutral' as const,
      trendValue: 'stable'
    },
    {
      label: 'Active Sessions',
      value: activeSessions,
      trend: null,
      trendValue: ''
    },
    {
      label: 'Models Deployed',
      value: modelsDeployed,
      trend: null,
      trendValue: ''
    }
  ];
/*--------------------------------------------------------------------------------------------------------------------------------*/
  return (
    <div className="performance-metrics-container">
      <h3 className="metrics-title">Model Performance Metrics</h3>
      <div className="metrics-grid">
        {metrics.map((metric, index) => (
          <MetricCard
            key={index}
            label={metric.label}
            value={metric.value}
            trend={metric.trend}
            trendValue={metric.trendValue}
          />
        ))}
      </div>
    </div>
  );
}