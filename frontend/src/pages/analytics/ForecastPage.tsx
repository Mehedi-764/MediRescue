
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Medicine = {
  id: number;
  name: string;
  category: string;
  currentStock: number;
  dailyAverage: number;
  growth: number;
  confidence: number;
};

const medicines: Medicine[] = [
  { id: 1, name: "Napa Extra", category: "Pain Relief", currentStock: 120, dailyAverage: 22, growth: 18, confidence: 94 },
  { id: 2, name: "Seclo 20mg", category: "Gastric", currentStock: 85, dailyAverage: 12, growth: 8, confidence: 91 },
  { id: 3, name: "Napa Extend", category: "Pain Relief", currentStock: 45, dailyAverage: 16, growth: 25, confidence: 88 },
  { id: 4, name: "Ceevit 250mg", category: "Vitamin", currentStock: 210, dailyAverage: 10, growth: -5, confidence: 96 },
  { id: 5, name: "Sergel 20mg", category: "Gastric", currentStock: 30, dailyAverage: 14, growth: 32, confidence: 89 },
  { id: 6, name: "Napa 500mg", category: "Pain Relief", currentStock: 180, dailyAverage: 25, growth: 12, confidence: 93 },
];

const trendData = [
  { day: "Mon", actual: 120, predicted: 130 },
  { day: "Tue", actual: 145, predicted: 140 },
  { day: "Wed", actual: 132, predicted: 150 },
  { day: "Thu", actual: 170, predicted: 160 },
  { day: "Fri", actual: 155, predicted: 175 },
  { day: "Sat", actual: 190, predicted: 185 },
  { day: "Sun", actual: 175, predicted: 200 },
];

export default function ForecastPage() {
  const [period, setPeriod] = useState<7 | 30>(7);
  const [search, setSearch] = useState("");

  const forecast = useMemo(() => {
    return medicines.map((medicine) => {
      const predictedDemand = Math.ceil(
        medicine.dailyAverage *
        period *
        (1 + medicine.growth / 100)
      );

      const reorder = Math.max(
        0,
        Math.ceil(predictedDemand * 1.2 - medicine.currentStock)
      );

      const daysRemaining = Math.floor(
        medicine.currentStock / Math.max(medicine.dailyAverage, 1)
      );

      return {
        ...medicine,
        predictedDemand,
        reorder,
        daysRemaining,
        risk:
          daysRemaining <= 3
            ? "Critical"
            : daysRemaining <= 7
            ? "High"
            : daysRemaining <= 14
            ? "Medium"
            : "Low",
      };
    });
  }, [period]);

  const filtered = forecast.filter((medicine) =>
    medicine.name.toLowerCase().includes(search.toLowerCase())
  );

  const totalDemand = forecast.reduce(
    (sum, item) => sum + item.predictedDemand,
    0
  );

  const totalReorder = forecast.reduce(
    (sum, item) => sum + item.reorder,
    0
  );

  const highRisk = forecast.filter(
    (item) => item.risk === "Critical" || item.risk === "High"
  ).length;

  const highDemand = [...forecast].sort(
    (a, b) => b.predictedDemand - a.predictedDemand
  )[0];

  return (
    <div className="space-y-6 pb-8 text-slate-800">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-600">
            <BrainCircuit size={17} />
            Intelligent Inventory
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Smart Demand Forecasting
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Predict medicine demand and make smarter inventory decisions.
          </p>
        </div>

        <button
          onClick={() => {
            setSearch("");
            setPeriod(7);
          }}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Reset Forecast
        </button>
      </div>

      {/* Forecast period */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <CalendarDays size={20} />
          </div>
          <div>
            <p className="font-semibold text-slate-800">Forecast Period</p>
            <p className="text-xs text-slate-500">Choose prediction range</p>
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-100 p-1">
          {[7, 30].map((days) => (
            <button
              key={days}
              onClick={() => setPeriod(days as 7 | 30)}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                period === days
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Next {days} Days
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Predicted Demand"
          value={totalDemand.toLocaleString()}
          subtitle={`Units expected in ${period} days`}
          icon={<TrendingUp size={21} />}
          color="emerald"
        />
        <KpiCard
          title="Recommended Reorder"
          value={totalReorder.toLocaleString()}
          subtitle="Additional units suggested"
          icon={<ShoppingCart size={21} />}
          color="blue"
        />
        <KpiCard
          title="Stock-out Risk"
          value={highRisk.toString()}
          subtitle="Medicines requiring attention"
          icon={<AlertTriangle size={21} />}
          color="rose"
        />
        <KpiCard
          title="Highest Demand"
          value={highDemand.name}
          subtitle={`${highDemand.predictedDemand} units predicted`}
          icon={<Activity size={21} />}
          color="violet"
        />
      </div>

      {/* Chart and insight */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">Demand Trend Analysis</h2>
              <p className="mt-1 text-xs text-slate-500">
                Historical demand vs predicted demand
              </p>
            </div>
            <div className="flex gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                Actual
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Predicted
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="forecastGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94a3b8", fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="actual" stroke="#94a3b8" strokeWidth={2} fill="transparent" />
                <Area type="monotone" dataKey="predicted" stroke="#10b981" strokeWidth={2.5} fill="url(#forecastGreen)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900 p-5 text-white">
          <div className="mb-4 flex items-center gap-2 text-emerald-400">
            <BrainCircuit size={20} />
            <span className="text-sm font-semibold">AI Business Insight</span>
          </div>

          <h3 className="text-xl font-bold leading-snug">
            {highDemand.name} is expected to lead demand.
          </h3>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            The estimated demand is {highDemand.predictedDemand} units over the
            next {period} days. Current stock is {highDemand.currentStock} units.
          </p>

          <div className="my-5 h-px bg-slate-700" />

          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Demand growth</span>
            <span className={`font-bold ${highDemand.growth >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {highDemand.growth > 0 ? "+" : ""}{highDemand.growth}%
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-slate-400">Forecast confidence</span>
            <span className="font-bold text-white">{highDemand.confidence}%</span>
          </div>

          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${highDemand.confidence}%` }}
            />
          </div>

          <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <p className="text-xs leading-5 text-emerald-200">
              Recommendation: Review stock levels and plan procurement before
              the expected demand period.
            </p>
          </div>
        </div>
      </div>

      {/* Medicine forecast table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Medicine-wise Forecast</h2>
            <p className="mt-1 text-xs text-slate-500">
              Demand prediction and replenishment recommendations
            </p>
          </div>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicine..."
            className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 sm:w-64"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">Current Stock</th>
                <th className="px-5 py-4 font-semibold">Predicted Demand</th>
                <th className="px-5 py-4 font-semibold">Reorder Qty</th>
                <th className="px-5 py-4 font-semibold">Days Left</th>
                <th className="px-5 py-4 font-semibold">Risk Level</th>
                <th className="px-5 py-4 font-semibold">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">{item.name}</p>
                    <p className="mt-1 text-xs text-slate-400">{item.category}</p>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">{item.currentStock} units</td>
                  <td className="px-5 py-4">
                    <span className="font-semibold text-slate-800">{item.predictedDemand}</span>
                    <span className={`ml-2 inline-flex items-center text-xs font-semibold ${item.growth >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                      {item.growth >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                      {Math.abs(item.growth)}%
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {item.reorder > 0 ? (
                      <span className="font-bold text-blue-600">{item.reorder} units</span>
                    ) : (
                      <span className="text-slate-400">No reorder</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{item.daysRemaining} days</td>
                  <td className="px-5 py-4">
                    <RiskBadge risk={item.risk} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${item.confidence}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-slate-600">{item.confidence}%</span>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No medicines found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Methodology note */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
        <CheckCircle2 className="mt-0.5 shrink-0 text-blue-600" size={19} />
        <div>
          <p className="text-sm font-semibold text-blue-900">Forecasting Methodology</p>
          <p className="mt-1 text-xs leading-5 text-blue-800">
            This prototype uses average daily demand adjusted by an estimated
            growth rate. Reorder quantity includes a 20% safety buffer. These
            are illustrative estimates based on sample data, not a trained
            machine-learning model.
          </p>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: "emerald" | "blue" | "rose" | "violet";
}) {
  const styles = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    rose: "bg-rose-50 text-rose-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${styles[color]}`}>{icon}</div>
      </div>
      <h3 className="mt-4 truncate text-2xl font-bold text-slate-900">{value}</h3>
      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

function RiskBadge({ risk }: { risk: string }) {
  const styles: Record<string, string> = {
    Critical: "bg-rose-100 text-rose-700",
    High: "bg-orange-100 text-orange-700",
    Medium: "bg-amber-100 text-amber-700",
    Low: "bg-emerald-100 text-emerald-700",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[risk]}`}>
      {risk}
    </span>
  );
}
