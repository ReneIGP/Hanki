export type MetricCardProps = {
  label: string;
  value: string | number;
  trend?: 'up' | 'down' | 'neutral' | null; 
  trendValue?: string;
}

export type MainProps = {
  activeSessions: number;
  modelsDeployed: number;
}