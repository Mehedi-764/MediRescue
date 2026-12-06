
import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Package,
  Pill,
  RefreshCw,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Range = "7 days" | "30 days" | "6 months" | "This year";

const monthlyData = [
  { month: "Jun", sales: 42000, purchases: 28000 },
  { month: "Jul", sales: 48000, purchases: 31000 },
  { month: "Aug", sales: 45500, purchases: 29500 },
  { month: "Sep", sales: 56000, purchases: 36000 },
  { month: "Oct", sales: 52000, purchases: 34000 },
  { month: "Nov", sales: 63500, purchases: 40500 },
];

const weeklyData = [
  { month: "Mon", sales: 8200, purchases: 5100 },
  { month: "Tue", sales: 9600, purchases: 6200 },
  { month: "Wed", sales: 7400, purchases: 4800 },
  { month: "Thu", sales: 11200, purchases: 7000 },
  { month: "Fri", sales: 10300, purchases: 6500 },
  { month: "Sat", sales: 12800, purchases: 8200 },
  { month: "Sun", sales: 9000, purchases: 5600 },
];

const yearlyData = [
  { month: "Jan", sales: 38000, purchases: 25000 },
  { month: "Feb", sales: 41000, purchases: 27000 },
  { month: "Mar", sales: 45000, purchases: 29000 },
  { month: "Apr", sales: 47000, purchases: 30000 },
  { month: "May", sales: 49000, purchases: 32000 },
  { month: "Jun", sales: 42000, purchases: 28000 },
  { month: "Jul", sales: 48000, purchases: 31000 },
  { month: "Aug", sales: 45500, purchases: 29500 },
  { month: "Sep", sales: 56000, purchases: 36000 },
  { month: "Oct", sales: 52000, purchases: 34000 },
  { month: "Nov", sales: 63500, purchases: 40500 },
];

const topMedicines = [
  { name: "Napa Extra", category: "Analgesic", units: 1240, revenue: 6200, percentage: 92 },
  { name: "Seclo 20mg", category: "Antacid", units: 980, revenue: 4900, percentage: 78 },
  { name: "Napa Extend", category: "Analgesic", units: 850, revenue: 6800, percentage: 68 },
  { name: "Ceevit 250mg", category: "Vitamin", units: 720, revenue: 2880, percentage: 58 },
  { name: "Sergel 20mg", category: "Antacid", units: 610, revenue: 3660, percentage: 49 },
];

const stockData = [
  { name: "Healthy Stock", value: 68, color: "#10b981" },
  { name: "Low Stock", value: 20, color: "#f59e0b" },
  { name: "Out of Stock", value: 12, color: "#f43f5e" },
];

const expiryData = [
  { name: "Expired", batches: 4, units: 85, color: "#f43f5e" },
  { name: "0–30 days", batches: 7, units: 180, color: "#f97316" },
  { name: "31–60 days", batches: 9, units: 260, color: "#f59e0b" },
  { name: "61–90 days", batches: 12, units: 390, color: "#3b82f6" },
];

const transferData = [
  { status: "Received", count: 18, color: "#10b981" },
  { status: "Pending", count: 6, color: "#f59e0b" },
  { status: "Dispatched", count: 4, color: "#8b5cf6" },
  { status: "Rejected", count: 2, color: "#f43f5e" },
];

function AnalyticsPage() {
  const [range, setRange] = useState<Range>("6 months");

  const chartData = useMemo(() => {
    if (range === "7 days" || range === "30 days") {
      return weeklyData;
    }

    if (range === "This year") {
      return yearlyData;
    }

    return monthlyData;
  }, [range]);

  const totals = useMemo(() => {
    return chartData.reduce(
      (acc, item) => ({
        sales: acc.sales + item.sales,
        purchases: acc.purchases + item.purchases,
      }),
      { sales: 0, purchases: 0 }
    );
  }, [chartData]);

  const formatMoney = (amount: number) =>
    `৳${amount.toLocaleString("en-BD")}`;

  const rangeLabel =
    range === "7 days"
      ? "Last 7 days"
      : range === "30 days"
        ? "Last 30 days"
        : range === "This year"
          ? "January – November"
          : "June – November";

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Overview</span>
            <span>/</span>
            <span className="text-emerald-600">Analytics</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Business Analytics
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Understand your pharmacy performance, inventory health and demand trends.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
          <CalendarDays size={17} className="text-slate-500" />
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as Range)}
            className="bg-transparent text-sm font-medium text-slate-700 outline-none"
          >
            <option value="7 days">Last 7 days</option>
            <option value="30 days">Last 30 days</option>
            <option value="6 months">Last 6 months</option>
            <option value="This year">This year</option>
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Sales"
          value={formatMoney(totals.sales)}
          note={rangeLabel}
          icon={<Wallet size={21} />}
          color="emerald"
          trend="+12.8%"
          trendUp
        />

        <MetricCard
          title="Total Purchases"
          value={formatMoney(totals.purchases)}
          note={rangeLabel}
          icon={<Package size={21} />}
          color="blue"
          trend="+8.2%"
          trendUp
        />

        <MetricCard
          title="Inventory Health"
          value="68%"
          note="Healthy stock percentage"
          icon={<Activity size={21} />}
          color="amber"
          trend="20% low stock"
          trendUp={false}
        />

        <MetricCard
          title="Transfer Success"
          value="90%"
          note="Successful transfer rate"
          icon={<RefreshCw size={21} />}
          color="purple"
          trend="18 received"
          trendUp
        />
      </div>

      {/* Sales and Purchase Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">
              Sales & Purchase Performance
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Revenue and procurement trends · {rangeLabel}
            </p>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Sales
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
              Purchases
            </span>
          </div>
        </div>

        <div className="mt-6 h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="purchaseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickFormatter={(value) => `${value / 1000}k`}
              />
              <Tooltip
                formatter={(value) => formatMoney(Number(value))}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="sales"
                name="Sales"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#salesGradient)"
              />
              <Area
                type="monotone"
                dataKey="purchases"
                name="Purchases"
                stroke="#3b82f6"
                strokeWidth={2.5}
                fill="url(#purchaseGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Inventory Analysis */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="font-bold text-slate-900">
              Inventory Health Analysis
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Current distribution of stock availability
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-2 sm:grid-cols-2">
            <div className="h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {stockData.map((item) => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-5">
              {stockData.map((item) => (
                <div key={item.name}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-800">
                      {item.value}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.value}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="font-bold text-slate-900">
              Expiry & Wastage Risk
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Batch distribution by expiry window
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {expiryData.map((item) => (
              <div key={item.name}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {item.name}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-bold text-slate-800">
                      {item.batches} batches
                    </span>
                    <span className="ml-2 text-xs text-slate-400">
                      ({item.units} units)
                    </span>
                  </div>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(item.units / 390) * 100}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-3">
            <AlertTriangle
              size={18}
              className="mt-0.5 shrink-0 text-amber-600"
            />
            <div>
              <p className="text-sm font-semibold text-amber-800">
                Expiry attention required
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-700">
                265 units are expired or expected to expire within 30 days.
                Review these batches and prioritize FEFO.
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Top Medicines */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">
              Top Selling Medicines
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Best-performing products by units sold
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <Pill size={20} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold">Units Sold</th>
                <th className="px-5 py-4 font-semibold">Sales Value</th>
                <th className="px-5 py-4 font-semibold">Demand Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topMedicines.map((medicine, index) => (
                <tr key={medicine.name} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                        {index + 1}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {medicine.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-500">
                    {medicine.category}
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-700">
                    {medicine.units.toLocaleString()}
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-700">
                    ৳{medicine.revenue.toLocaleString()}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${medicine.percentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-600">
                        {medicine.percentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transfer Analytics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
            <Truck size={20} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">
              Pharmacy Network Transfers
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Transfer request status distribution
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={transferData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="status"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Transfers" radius={[6, 6, 0, 0]}>
                  {transferData.map((item) => (
                    <Cell key={item.status} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {transferData.map((item) => (
              <div
                key={item.status}
                className="flex flex-col justify-center rounded-xl border border-slate-100 bg-slate-50 p-4"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-medium text-slate-500">
                    {item.status}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {item.count}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  transfer requests
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer insight */}
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-2.5 text-emerald-600 shadow-sm">
            <TrendingUp size={20} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">
              Business Insight
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Sales are higher than purchases in the selected sample period.
              Napa Extra leads the sample medicine sales, while expiry-risk
              batches need attention. Consider replenishing low-stock medicines
              and reviewing near-expiry batches before placing new orders.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  note,
  icon,
  color,
  trend,
  trendUp,
}: {
  title: string;
  value: string;
  note: string;
  icon: React.ReactNode;
  color: string;
  trend: string;
  trendUp: boolean;
}) {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{note}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3">
        {trendUp ? (
          <ArrowUpRight size={15} className="text-emerald-600" />
        ) : (
          <ArrowDownRight size={15} className="text-amber-600" />
        )}
        <span
          className={`text-xs font-semibold ${
            trendUp ? "text-emerald-600" : "text-amber-600"
          }`}
        >
          {trend}
        </span>
        <span className="text-xs text-slate-400">sample insight</span>
      </div>
    </div>
  );
}

export default AnalyticsPage;
