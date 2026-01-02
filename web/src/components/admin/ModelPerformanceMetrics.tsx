import type { MainProps } from "../../types/metricCardProps";
import { Card } from "../ui/card";
import { ProgressBar } from "../ui/progressBar";

export default function ModelPerformanceMetrics({
  modelsAvailable,
  accuracy,
  f1Score,
  precision,
  recall,
  activeModelName = null,
  activeModelId = null,
  previousModelId = null,
  confusionMatrix = [],
}: MainProps) {
  const formatter = new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });

  const percent = (v: number) => {
    if (!isFinite(v) || v == null) return 0;
    return Math.max(0, Math.min(100, Math.round(v * 100)));
  };

  const renderConfusionMatrix = () => {
    if (!confusionMatrix || confusionMatrix.length === 0) {
      return <div className="text-xs text-gray-500">No confusion matrix available</div>;
    }

    const labels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

    return (
      <div className="overflow-x-auto">
        <table className="table-auto border-collapse text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1 border text-center font-semibold"></th>
              {labels.map(label => (
                <th key={label} className="px-2 py-1 border text-center font-semibold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {confusionMatrix.map((row, i) => (
              <tr key={i}>
                <td className="px-2 py-1 border text-center font-semibold bg-gray-50">
                  {labels[i]}
                </td>
                {row.map((val, j) => (
                  <td
                    key={`${i}-${j}`}
                    className={`px-2 py-1 border text-center ${
                      i === j
                        ? "bg-emerald-50 font-semibold text-emerald-700"
                        : "bg-white"
                    }`}
                    style={{ minWidth: 36 }}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <section className="my-8">
      <h3 className="text-2xl font-bold mb-1">Model Performance Metrics</h3>
      <p className="text-sm text-gray-600 mb-6">
        Overview of deployed models and the currently active model
      </p>

     
<div className="grid grid-cols-1 lg:grid-cols-13 gap-2 mb-4">
  
  <div className="lg:col-span-5">
    <Card className="p-5 bg-gradient-to-br from-slate-50 to-white border shadow-sm h-full">
      <div className="mb-3">
        <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
          Active Model
        </div>
        <div className="text-lg font-semibold break-all p-5">
          {activeModelName ?? "—"}
        </div>
        <div className="text-xs text-gray-500 mt-1">
          ID: {activeModelId ?? "—"}
          {previousModelId ? ` • Prev: ${previousModelId}` : ""}
        </div>
      </div>
    </Card>
  </div>

  <div className="lg:col-span-4">
    <MetricCard
      label="Accuracy"
      value={formatter.format(accuracy)}
      percent={percent(accuracy)}
      barColor="bg-indigo-500"
    />
  </div>

  <div className="lg:col-span-4">
    <MetricCard
      label="F1 Score"
      value={formatter.format(f1Score)}
      percent={percent(f1Score)}
      barColor="bg-indigo-500"
    />
  </div>
</div>

<div className="grid grid-cols-1 md:grid-cols-3 gap-2">
  <Card className="p-5 bg-white border shadow-sm">
    <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
      Total Models Available
    </div>
    <div className="text-4xl font-bold mt-2">{modelsAvailable}</div>
  </Card>

  <MetricCard
    label="Precision"
    value={formatter.format(precision)}
    percent={percent(precision)}
    barColor="bg-yellow-500"
  />

  <MetricCard
    label="Recall"
    value={formatter.format(recall)}
    percent={percent(recall)}
    barColor="bg-rose-500"
  />
</div>

<div className="mt-4">
  <div className="lg:col-span-5">
    <Card className="p-5 bg-gradient-to-br from-slate-50 to-white border shadow-sm h-full">
      <div className="mb-3">
        <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
          Confusion Matrix
        </div>
      </div>
      <div className="pt-3 border-t">
        {renderConfusionMatrix()}
      </div>
    </Card>
  </div>
</div>

    </section>
  );
}

/* ---------- Reusable metric card ---------- */

function MetricCard({
  label,
  value,
  percent,
  barColor,
  showPercent = false,
}: {
  label: string;
  value: string;
  percent: number;
  barColor: string;
  showPercent?: boolean;
}) {
  const gradient = barColor.includes("indigo")
    ? "bg-gradient-to-r from-indigo-500 to-purple-500"
    : barColor.includes("yellow")
    ? "bg-gradient-to-r from-yellow-400 to-orange-400"
    : barColor.includes("rose")
    ? "bg-gradient-to-r from-rose-500 to-pink-400"
    : barColor.includes("emerald")
    ? "bg-gradient-to-r from-emerald-500 to-teal-400"
    : "bg-gradient-to-r from-slate-400 to-slate-600";
  return (
    <Card className="p-5 bg-white border shadow-sm h-full flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
          {label}
        </div>
        {showPercent && (
          <div className="text-xs text-gray-500">{percent}%</div>
        )}
      </div>

      <div className="text-2xl font-bold mb-3">{value}</div>

     <div className="mt-auto">
  <ProgressBar value={percent} gradient={gradient} />
</div>

    </Card>
  );
}
