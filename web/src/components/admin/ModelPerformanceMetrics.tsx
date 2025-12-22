import type { MainProps } from "../../types/metricCardProps";
import { Card } from "../ui/card";

/*--------------------------------------------------------------------------------------------------------------------------------*/
//mock data
export default function ModelPerformanceMetrics({
  modelsDeployed,
  accuracy,
  f1Score,
  precision,
  recall,
}: MainProps) {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });

  return (
    <div className="my-8">
      <h3 className="text-2xl font-bold mb-4">Model Performance Metrics</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 w-full gap-4">
        <Card className="w-60 gap-0 p-2 m-0">
          <div className="text-lg font-bold">Models Deployed</div>
          <div>{modelsDeployed}</div>
        </Card>
        <Card className="w-60 gap-0 p-2 m-0">
          <div className="text-lg font-bold">Accuracy</div>
          <div>{formatter.format(accuracy)}</div>
        </Card>
        <Card className="w-60 gap-0 p-2 m-0">
          <div className="text-lg font-bold">F1 Score</div>
          <div>{formatter.format(f1Score)}</div>
        </Card>
        <Card className="w-60 gap-0 p-2 m-0">
          <div className="text-lg font-bold">Precision</div>
          <div>{formatter.format(precision)}</div>
        </Card>
        <Card className="w-60 gap-0 p-2 m-0">
          <div className="text-lg font-bold">Recall</div>
          <div>{formatter.format(recall)}</div>
        </Card>
      </div>
    </div>
  );
}
