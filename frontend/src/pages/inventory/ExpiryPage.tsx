
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  Package,
  Search,
  ShieldAlert,
  TrendingDown,
  Loader2,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

type ApiBatch = {
  id: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number | string;
  sellingPrice?: number | string;
  inventory: {
    medicine: {
      name: string;
      genericName?: string;
      category?: string;
      dosageForm?: string;
      strength?: string;
    };
  };
};

type ExpiryApiResponse = {
  success: boolean;
  message?: string;
  summary?: {
    expiredBatches: number;
    expiringWithin30Days: number;
    expiringWithin60Days: number;
    expiringWithin90Days: number;
    expiredStockValue: number | string;
    potentialWastage30Days: number | string;
    potentialWastage60Days: number | string;
    potentialWastage90Days: number | string;
  };
  data: {
    expired: ApiBatch[];
    expiring30: ApiBatch[];
    expiring60: ApiBatch[];
    expiring90: ApiBatch[];
  };
};

type ExpiryBatch = {
  id: string;
  medicine: string;
  batchNo: string;
  category: string;
  expiry: string;
  quantity: number;
  unitCost: number;
  supplier: string;
};

function getDaysLeft(expiry: string) {
  const [year, month, day] = expiry.slice(0, 10).split("-").map(Number);

  const expiryUTC = Date.UTC(year, month - 1, day);
  const today = new Date();

  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  return Math.round((expiryUTC - todayUTC) / (1000 * 60 * 60 * 24));
}

function getExpiryStatus(days: number) {
  if (days < 0) return "Expired";
  if (days <= 30) return "Within 30 Days";
  if (days <= 60) return "Within 60 Days";
  if (days <= 90) return "Within 90 Days";
  return "Safe";
}

function formatDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB");
}

function formatMoney(value: number) {
  return `৳${value.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;
}

function ExpiryPage() {
  const [batches, setBatches] = useState<ExpiryBatch[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchExpiryReport = async () => {
    const pharmacyId = localStorage.getItem("pharmacy_id");

    if (!pharmacyId) {
      setError("No pharmacy selected. Please select a pharmacy first.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get<ExpiryApiResponse>(
        `/expiry/${pharmacyId}`
      );

      const report = response.data;

      if (!report.success || !report.data) {
        throw new Error(report.message || "Unable to load expiry report.");
      }

      const allApiBatches = [
        ...(report.data.expired || []),
        ...(report.data.expiring30 || []),
        ...(report.data.expiring60 || []),
        ...(report.data.expiring90 || []),
      ];

      const mappedBatches: ExpiryBatch[] = allApiBatches.map((batch) => ({
        id: batch.id,
        medicine: batch.inventory?.medicine?.name || "Unknown Medicine",
        batchNo: batch.batchNumber,
        category:
          batch.inventory?.medicine?.dosageForm ||
          batch.inventory?.medicine?.category ||
          "Medicine",
        expiry: batch.expiryDate,
        quantity: Number(batch.quantity || 0),
        unitCost: Number(batch.purchasePrice || 0),
        supplier: "—",
      }));

      setBatches(mappedBatches);
    } catch (err: any) {
      console.error("Expiry report error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load expiry report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpiryReport();
  }, []);

  const enrichedBatches = useMemo(() => {
    return batches.map((batch) => {
      const daysLeft = getDaysLeft(batch.expiry);

      return {
        ...batch,
        daysLeft,
        status: getExpiryStatus(daysLeft),
        stockValue: batch.quantity * batch.unitCost,
      };
    });
  }, [batches]);

  const expiredBatches = enrichedBatches.filter(
    (batch) => batch.daysLeft < 0
  );

  const within30 = enrichedBatches.filter(
    (batch) => batch.daysLeft >= 0 && batch.daysLeft <= 30
  );

  const within60 = enrichedBatches.filter(
    (batch) => batch.daysLeft > 30 && batch.daysLeft <= 60
  );

  const within90 = enrichedBatches.filter(
    (batch) => batch.daysLeft > 60 && batch.daysLeft <= 90
  );

  const riskBatches = enrichedBatches.filter(
    (batch) => batch.daysLeft <= 90
  );

  const totalRiskValue = riskBatches.reduce(
    (sum, batch) => sum + batch.stockValue,
    0
  );

  const filteredBatches = enrichedBatches
    .filter((batch) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        batch.medicine.toLowerCase().includes(searchTerm) ||
        batch.batchNo.toLowerCase().includes(searchTerm) ||
        batch.supplier.toLowerCase().includes(searchTerm);

      const matchesFilter =
        filter === "All" ||
        (filter === "Expired" && batch.daysLeft < 0) ||
        (filter === "Within 30 Days" &&
          batch.daysLeft >= 0 &&
          batch.daysLeft <= 30) ||
        (filter === "Within 60 Days" &&
          batch.daysLeft > 30 &&
          batch.daysLeft <= 60) ||
        (filter === "Within 90 Days" &&
          batch.daysLeft > 60 &&
          batch.daysLeft <= 90) ||
        (filter === "Safe" && batch.daysLeft > 90);

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
        <p className="text-sm text-slate-500">
          Loading expiry report...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <AlertTriangle className="mx-auto text-rose-500" size={32} />
        <h2 className="mt-3 font-bold text-slate-900">
          Unable to load expiry report
        </h2>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <button
          onClick={fetchExpiryReport}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Inventory</span>
            <span>/</span>
            <span className="text-emerald-600">Expiry Tracking</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Expiry Tracking
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor medicine expiry dates and identify potential stock wastage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
            <CalendarDays size={17} className="text-emerald-600" />
            <span>Today: {new Date().toLocaleDateString("en-GB")}</span>
          </div>

          <button
            onClick={fetchExpiryReport}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Expired Batches"
          value={expiredBatches.length.toString()}
          subtitle={`${expiredBatches.reduce((sum, b) => sum + b.quantity, 0)} units expired`}
          icon={<ShieldAlert size={21} />}
          color="rose"
        />

        <SummaryCard
          title="Expiring in 30 Days"
          value={within30.length.toString()}
          subtitle="Immediate attention required"
          icon={<AlertTriangle size={21} />}
          color="amber"
        />

        <SummaryCard
          title="Expiring in 60 Days"
          value={within60.length.toString()}
          subtitle="Plan stock movement"
          icon={<Clock size={21} />}
          color="orange"
        />

        <SummaryCard
          title="Expiring in 90 Days"
          value={within90.length.toString()}
          subtitle="Monitor upcoming expiry"
          icon={<Package size={21} />}
          color="blue"
        />
      </div>

      {/* Risk Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-rose-700">
                Potential Stock Wastage
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                {formatMoney(totalRiskValue)}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Estimated purchase value of expired and next 90-day expiry stock
              </p>
            </div>

            <div className="rounded-xl bg-rose-100 p-3 text-rose-600">
              <TrendingDown size={23} />
            </div>
          </div>

          <div className="mt-5 h-2 overflow-hidden rounded-full bg-rose-100">
            <div
              className="h-full rounded-full bg-rose-500"
              style={{
                width: `${
                  enrichedBatches.length
                    ? Math.min(
                        (riskBatches.length / enrichedBatches.length) * 100,
                        100
                      )
                    : 0
                }%`,
              }}
            />
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {riskBatches.length} of {enrichedBatches.length} batches are in the expiry risk window
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            Expiry Risk Summary
          </p>

          <div className="mt-5 space-y-4">
            <RiskRow label="Expired" count={expiredBatches.length} color="bg-rose-500" />
            <RiskRow label="0–30 days" count={within30.length} color="bg-amber-500" />
            <RiskRow label="31–60 days" count={within60.length} color="bg-orange-500" />
            <RiskRow label="61–90 days" count={within90.length} color="bg-blue-500" />
          </div>
        </div>
      </div>

      {/* Expiry Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-slate-900">
              Medicine Expiry Schedule
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Batch-wise expiry dates, remaining units and estimated value
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine, batch..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option>All</option>
              <option>Expired</option>
              <option>Within 30 Days</option>
              <option>Within 60 Days</option>
              <option>Within 90 Days</option>
              <option>Safe</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">Batch Number</th>
                <th className="px-5 py-4 font-semibold">Supplier</th>
                <th className="px-5 py-4 font-semibold">Expiry Date</th>
                <th className="px-5 py-4 font-semibold">Days Left</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Stock Value</th>
                <th className="px-5 py-4 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredBatches.map((batch) => (
                <tr key={batch.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {batch.medicine}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {batch.category}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-mono text-xs text-slate-600">
                    {batch.batchNo}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {batch.supplier}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {formatDate(batch.expiry)}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`font-semibold ${
                        batch.daysLeft < 0
                          ? "text-rose-600"
                          : batch.daysLeft <= 30
                            ? "text-amber-600"
                            : "text-slate-700"
                      }`}
                    >
                      {batch.daysLeft < 0
                        ? `${Math.abs(batch.daysLeft)} days ago`
                        : `${batch.daysLeft} days`}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-700">
                    {batch.quantity.toLocaleString()} pcs
                  </td>

                  <td className="px-5 py-4 font-medium text-slate-700">
                    {formatMoney(batch.stockValue)}
                  </td>

                  <td className="px-5 py-4">
                    <ExpiryBadge status={batch.status} />
                  </td>
                </tr>
              ))}

              {filteredBatches.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    {batches.length === 0
                      ? "No expiry records found for this pharmacy."
                      : "No matching expiry records found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredBatches.length} of {batches.length} batches
        </div>
      </div>

    </div>
  );
}

function SummaryCard({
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
  color: string;
}) {
  const colors: Record<string, string> = {
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
    orange: "bg-orange-50 text-orange-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-slate-900">{value}</h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
}

function RiskRow({
  label,
  count,
  color,
}: {
  label: string;
  count: number;
  color: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        <span className="text-sm text-slate-600">{label}</span>
      </div>
      <span className="text-sm font-bold text-slate-800">{count}</span>
    </div>
  );
}

function ExpiryBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Expired: "bg-rose-50 text-rose-700",
    "Within 30 Days": "bg-amber-50 text-amber-700",
    "Within 60 Days": "bg-orange-50 text-orange-700",
    "Within 90 Days": "bg-blue-50 text-blue-700",
    Safe: "bg-emerald-50 text-emerald-700",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

export default ExpiryPage;
