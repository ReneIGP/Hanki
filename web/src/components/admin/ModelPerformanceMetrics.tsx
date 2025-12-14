import React from 'react';
import type { MetricCardProps, MainProps } from '../../types/metricCardProps';

const MetricCard: React.FC<MetricCardProps> = ({ label, value, trend, trendValue }) => {
  const getTrendIcon = () => {
    if (!trend) return null;
    if (trend === 'up') return '↑';
    if (trend === 'down') return '↓';
    return '→';
  };

  const getTrendClass = () => {
    if (!trend) return '';
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <div className="p-5 border border-gray-200 rounded-lg bg-white transition-shadow hover:shadow-md">
      <div className="text-sm text-gray-500 mb-2 font-medium">{label}</div>
      <div className="text-2xl font-bold text-black mb-2">{value}</div>
      {trend && trendValue && (
        <div className={`text-sm flex items-center gap-1 ${getTrendClass()}`}>
          <span className="font-bold text-base">{getTrendIcon()}</span>
          <span className="font-medium">{trendValue}</span>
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
    <div className="my-8">
      <h3 className="mb-4 text-lg text-gray-800">Model Performance Metrics</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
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