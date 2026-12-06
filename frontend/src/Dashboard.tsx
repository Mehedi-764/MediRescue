
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Boxes,
  Building2,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  X,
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

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "./services/api";

type AnyRecord = Record<string, any>;

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
      { label: "Analytics", icon: Activity, path: "/analytics" },
    ],
  },
  {
    title: "INVENTORY",
    items: [
      { label: "Medicines", icon: Package, path: "/medicines" },
      { label: "Stock Management", icon: Boxes, path: "/stock" },
      { label: "Expiry Tracking", icon: CalendarDays, path: "/expiry" },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Stock Transfers", icon: Truck, path: "/transfers" },
      { label: "Sales & Purchases", icon: ShoppingCart, path: "/sales-purchases" },
      { label: "Suppliers", icon: Building2, path: "/suppliers" },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Pharmacies", icon: Building2, path: "/pharmacies" },
      { label: "Staff & Users", icon: Users, path: "/staff" },
      { label: "Reports", icon: ClipboardList, path: "/reports" },
    ],
  },
];

const unwrap = (response: any): any => {
  let value = response?.data ?? response;

  for (let i = 0; i < 3; i += 1) {
    if (
      value &&
      !Array.isArray(value) &&
      typeof value === "object" &&
      "data" in value
    ) {
      value = value.data;
    } else {
      break;
    }
  }

  return value;
};

const asArray = (value: any): AnyRecord[] => {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];

  for (const key of [
    "items",
    "results",
    "records",
    "inventory",
    "batches",
    "transactions",
    "alerts",
  ]) {
    if (Array.isArray(value[key])) return value[key];
  }

  return [];
};

const numberValue = (...values: any[]): number => {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }

  return 0;
};

const formatCurrency = (value: number) =>
  `৳${value.toLocaleString("en-BD", {
    maximumFractionDigits: 0,
  })}`;

const formatDate = (value: any) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

function Dashboard() {
  const navigate = useNavigate();

  const [user] = useState<AnyRecord>(() => {
    try {
      return JSON.parse(localStorage.getItem("medirescue_user") || "{}");
    } catch {
      return {};
    }
  });

  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inventory, setInventory] = useState<AnyRecord[]>([]);
  const [expiryItems, setExpiryItems] = useState<AnyRecord[]>([]);
  const [lowStockItems, setLowStockItems] = useState<AnyRecord[]>([]);
  const [transactions, setTransactions] = useState<AnyRecord[]>([]);

  const pharmacyId =
    localStorage.getItem("pharmacy_id") ||
    localStorage.getItem("medirescue_pharmacy_id") ||
    "";

  const handleLogout = () => {
    localStorage.removeItem("medirescue_token");
    localStorage.removeItem("medirescue_user");
    localStorage.removeItem("pharmacy_id");
    localStorage.removeItem("medirescue_pharmacy_id");

    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!pharmacyId) {
      navigate("/select-pharmacy", { replace: true });
      return;
    }

    let cancelled = false;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");

      const requests = await Promise.allSettled([
        api.get(`/inventory/pharmacy/${pharmacyId}`),
        api.get(`/expiry/${pharmacyId}`),
        api.get(`/low-stock/${pharmacyId}`),
        api.get(`/sales-purchases/${pharmacyId}`),
      ]);

      if (cancelled) return;

      const [
        inventoryResult,
        expiryResult,
        lowStockResult,
        transactionResult,
      ] = requests;

      if (inventoryResult.status === "fulfilled") {
        setInventory(asArray(unwrap(inventoryResult.value)));
      }

      if (expiryResult.status === "fulfilled") {
        setExpiryItems(asArray(unwrap(expiryResult.value)));
      }

      if (lowStockResult.status === "fulfilled") {
        setLowStockItems(asArray(unwrap(lowStockResult.value)));
      }

      if (transactionResult.status === "fulfilled") {
        setTransactions(asArray(unwrap(transactionResult.value)));
      }

      const failed = requests.some(
        (result) => result.status === "rejected"
      );

      if (failed) {
        setError(
          "Some dashboard information could not be loaded. Please refresh or check the API server."
        );
      }

      setLoading(false);
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [pharmacyId, navigate]);

  const medicineCount = useMemo(() => {
    const ids = new Set(
      inventory
        .map((item) => item.medicineId ?? item.medicine?.id)
        .filter(Boolean)
        .map(String)
    );

    return ids.size || inventory.length;
  }, [inventory]);

  const stockValue = useMemo(() => {
    return inventory.reduce((total, item) => {
      const batches = Array.isArray(item.batches)
        ? item.batches
        : Array.isArray(item.medicineBatches)
          ? item.medicineBatches
          : [];

      const batchValue = batches.reduce(
        (sum: number, batch: AnyRecord) =>
          sum +
          numberValue(batch.quantity) *
            numberValue(batch.purchasePrice, batch.unitPrice),
        0
      );

      if (batches.length) return total + batchValue;

      return (
        total +
        numberValue(item.quantity, item.totalQuantity) *
          numberValue(item.purchasePrice, item.unitPrice)
      );
    }, 0);
  }, [inventory]);

  const chartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();

      date.setMonth(date.getMonth() - (5 - index));

      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        month: date.toLocaleDateString("en-US", {
          month: "short",
        }),
        stock: 0,
        sales: 0,
      };
    });

    transactions.forEach((transaction) => {
      const date = new Date(
        transaction.createdAt ?? transaction.updatedAt ?? ""
      );

      if (Number.isNaN(date.getTime())) return;

      const month = months.find(
        (item) =>
          item.key === `${date.getFullYear()}-${date.getMonth()}`
      );

      if (!month) return;

      const type = String(transaction.type ?? "").toUpperCase();

      const amount = numberValue(
        transaction.totalAmount,
        transaction.quantity * transaction.unitPrice
      );

      if (type === "SALE") month.sales += amount;
      if (type === "PURCHASE") month.stock += amount;
    });

    return months.map(({ month, stock, sales }) => ({
      month,
      stock,
      sales,
    }));
  }, [transactions]);

  const recentMedicines = useMemo(() => {
    return inventory.slice(0, 5).map((item) => {
      const medicine = item.medicine ?? item;

      const batches = Array.isArray(item.batches)
        ? item.batches
        : Array.isArray(item.medicineBatches)
          ? item.medicineBatches
          : [];

      const batch = batches[0] ?? {};

      const quantity = batches.length
        ? batches.reduce(
            (sum: number, current: AnyRecord) =>
              sum + numberValue(current.quantity),
            0
          )
        : numberValue(item.quantity, item.totalQuantity);

      const reorderLevel = numberValue(item.reorderLevel, 10);
      const expiry = batch.expiryDate ?? item.expiryDate;

      const status =
        quantity <= 0
          ? "Critical"
          : quantity <= reorderLevel
            ? "Low Stock"
            : "In Stock";

      return {
        id: item.id ?? medicine.id ?? medicine.name,
        name: medicine.name ?? "Medicine",
        category: medicine.category ?? medicine.dosageForm ?? "—",
        batch: batch.batchNumber ?? "—",
        stock: quantity,
        expiry,
        status,
      };
    });
  }, [inventory]);

  const nearExpiryCount = expiryItems.length;

  const salesTotal = transactions
    .filter((item) => String(item.type).toUpperCase() === "SALE")
    .reduce(
      (sum, item) =>
        sum +
        numberValue(
          item.totalAmount,
          item.quantity * item.unitPrice
        ),
      0
    );

  const stats = [
    {
      label: "Total Medicines",
      value: loading ? "…" : medicineCount.toLocaleString(),
      change: "In selected pharmacy",
      icon: Package,
      color: "bg-blue-50 text-blue-600",
      positive: true,
    },
    {
      label: "Total Stock Value",
      value: loading ? "…" : formatCurrency(stockValue),
      change: "Based on purchase price",
      icon: Boxes,
      color: "bg-violet-50 text-violet-600",
      positive: true,
    },
    {
      label: "Low Stock Items",
      value: loading ? "…" : lowStockItems.length.toLocaleString(),
      change: "Needs restocking",
      icon: AlertTriangle,
      color: "bg-amber-50 text-amber-600",
      positive: false,
    },
    {
      label: "Near Expiry",
      value: loading ? "…" : nearExpiryCount.toLocaleString(),
      change: "Expiry report items",
      icon: CalendarDays,
      color: "bg-rose-50 text-rose-600",
      positive: false,
    },
  ];

  const Sidebar = () => (
    <aside className="flex h-full flex-col bg-[#101c2c] text-white">
      <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/[0.07] px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 shadow-lg shadow-emerald-500/20">
          <Activity size={23} strokeWidth={2.5} />
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Medi<span className="text-emerald-400">Rescue</span>
          </h1>
          <p className="text-[10px] tracking-[2px] text-slate-400">
            SMART PHARMACY NETWORK
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        {navigation.map((group) => (
          <div key={group.title} className="mb-7">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.8px] text-slate-500">
              {group.title}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.label;

                return (
                  <button
                    key={item.label}
                    onClick={() => {
                      setActivePage(item.label);
                      setMobileOpen(false);
                      navigate(item.path);
                    }}
                    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 ${
                      active
                        ? "bg-emerald-500/15 font-semibold text-emerald-400"
                        : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={`shrink-0 transition-colors ${
                        active
                          ? "text-emerald-400"
                          : "text-slate-500 group-hover:text-white"
                      }`}
                    />

                    <span>{item.label}</span>

                    {item.label === "Stock Transfers" && (
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="shrink-0 border-t border-white/[0.07] p-4">
        <button
          onClick={() => navigate("/settings")}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <Settings size={18} />
          Settings
        </button>

        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.04] p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-sm font-bold text-emerald-400">
            {user.fullName?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user.fullName || "User"}
            </p>
            <p className="text-xs text-slate-400">Pharmacy Member</p>
          </div>

          <button
            onClick={handleLogout}
            title="Logout"
            className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-400"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-slate-800">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <div className="hidden w-[250px] shrink-0 lg:block xl:w-[260px]">
          <div className="sticky top-0 h-screen">
            <Sidebar />
          </div>
        </div>

        {/* Mobile Sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            />

            <div className="relative h-full w-[min(280px,85vw)] shadow-2xl">
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 z-10 rounded-lg p-1 text-white transition hover:bg-white/10"
              >
                <X size={21} />
              </button>

              <Sidebar />
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:h-[76px] sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="shrink-0 rounded-lg p-2 transition hover:bg-slate-100 lg:hidden"
              >
                <Menu size={22} />
              </button>

              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-800 sm:text-lg">
                  Dashboard
                </h2>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Manage your pharmacy operations
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 transition focus-within:border-emerald-400 md:flex">
                <Search size={17} className="text-slate-400" />

                <input
                  placeholder="Search anything..."
                  className="w-32 bg-transparent text-sm outline-none lg:w-48"
                />

                <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
                  ⌘ K
                </kbd>
              </div>

              <button
                onClick={() => navigate("/notifications")}
                className="relative rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600"
                aria-label="Notifications"
              >
                <Bell size={19} />

                {(lowStockItems.length + expiryItems.length) > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
                )}
              </button>

              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                  {user.fullName?.charAt(0)?.toUpperCase() || "U"}
                </div>

                <div className="hidden min-w-0 lg:block">
                  <p className="max-w-[130px] truncate text-xs font-semibold text-slate-700">
                    {user.fullName || "User"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Pharmacy Member
                  </p>
                </div>

                <ChevronDown size={15} className="text-slate-400" />
              </div>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-7">
            {/* Welcome Section */}
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Good morning, {user.fullName?.split(" ")[0] || "there"} 👋
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Here's what's happening with your pharmacy today.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                  <CalendarDays size={16} className="text-slate-400" />
                  <span>Live overview</span>
                </div>

                <button
                  onClick={() => navigate("/medicines")}
                  className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/10 transition hover:bg-emerald-700 active:scale-[0.98]"
                >
                  <Plus size={17} />
                  Add Medicine
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            {/* Statistics */}
            <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className="group rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.label}
                      </p>

                      <div className={`rounded-lg p-2.5 ${stat.color}`}>
                        <Icon size={19} />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
                      <h3 className="text-2xl font-bold tracking-tight text-slate-900">
                        {stat.value}
                      </h3>

                      <span
                        className={`flex items-center gap-1 text-[11px] font-semibold ${
                          stat.positive
                            ? "text-emerald-600"
                            : "text-amber-600"
                        }`}
                      >
                        {stat.positive ? (
                          <ArrowUpRight size={14} />
                        ) : (
                          <ArrowDownRight size={14} />
                        )}

                        {stat.change}
                      </span>
                    </div>

                    <p className="mt-2 text-[11px] text-slate-400">
                      {stat.label === "Total Stock Value"
                        ? "Estimated inventory purchase value"
                        : "Current selected pharmacy data"}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Analytics and Quick Actions */}
            <div className="mb-7 grid grid-cols-1 gap-5 xl:grid-cols-3">
              <section className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Sales & Purchase Overview
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Transaction value over the last six months
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Purchases
                    </span>

                    <span className="flex items-center gap-1.5 text-slate-500">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      Sales
                    </span>
                  </div>
                </div>

                <div className="h-[230px] w-full sm:h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={chartData}
                      margin={{
                        top: 10,
                        right: 10,
                        left: -18,
                        bottom: 0,
                      }}
                    >
                      <defs>
                        <linearGradient
                          id="stockGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#10b981"
                            stopOpacity={0.2}
                          />
                          <stop
                            offset="95%"
                            stopColor="#10b981"
                            stopOpacity={0}
                          />
                        </linearGradient>

                        <linearGradient
                          id="salesGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#3b82f6"
                            stopOpacity={0.15}
                          />
                          <stop
                            offset="95%"
                            stopColor="#3b82f6"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#eef2f7"
                      />

                      <XAxis
                        dataKey="month"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 12,
                        }}
                      />

                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        width={48}
                        tick={{
                          fill: "#94a3b8",
                          fontSize: 10,
                        }}
                      />

                      <Tooltip
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
                          fontSize: "12px",
                        }}
                        formatter={(value: any) =>
                          formatCurrency(Number(value))
                        }
                      />

                      <Area
                        type="monotone"
                        dataKey="stock"
                        name="Purchases"
                        stroke="#10b981"
                        strokeWidth={2.5}
                        fill="url(#stockGradient)"
                        activeDot={{ r: 5 }}
                      />

                      <Area
                        type="monotone"
                        dataKey="sales"
                        name="Sales"
                        stroke="#3b82f6"
                        strokeWidth={2.5}
                        fill="url(#salesGradient)"
                        activeDot={{ r: 5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-400">
                    Recorded sales
                  </p>
                  <p className="text-sm font-bold text-slate-800">
                    {formatCurrency(salesTotal)}
                  </p>
                </div>
              </section>

              {/* Quick Actions */}
              <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Quick Actions
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Frequently used operations
                    </p>
                  </div>

                  <TrendingUp
                    size={18}
                    className="text-emerald-600"
                  />
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: "Add New Medicine",
                      detail: "Register a medicine",
                      icon: Package,
                      color: "bg-emerald-50 text-emerald-600",
                      path: "/medicines",
                    },
                    {
                      label: "Record a Sale",
                      detail: "Process a new sale",
                      icon: ShoppingCart,
                      color: "bg-blue-50 text-blue-600",
                      path: "/sales-purchases",
                    },
                    {
                      label: "Stock Transfer",
                      detail: "Share stock with a pharmacy",
                      icon: Truck,
                      color: "bg-violet-50 text-violet-600",
                      path: "/transfers",
                    },
                    {
                      label: "Add Supplier",
                      detail: "Manage suppliers",
                      icon: Building2,
                      color: "bg-amber-50 text-amber-600",
                      path: "/suppliers",
                    },
                  ].map((action) => {
                    const Icon = action.icon;

                    return (
                      <button
                        key={action.label}
                        onClick={() => navigate(action.path)}
                        className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition-all duration-200 hover:border-emerald-200 hover:bg-emerald-50/40"
                      >
                        <div className={`rounded-lg p-2.5 ${action.color}`}>
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-700">
                            {action.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {action.detail}
                          </p>
                        </div>

                        <Plus
                          size={16}
                          className="shrink-0 text-slate-400 transition group-hover:text-emerald-600"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Medicine Inventory */}
            <section className="mb-7 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Medicine Inventory
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Latest stock records from your pharmacy
                  </p>
                </div>

                <button
                  onClick={() => navigate("/stock")}
                  className="text-sm font-semibold text-emerald-600 transition hover:text-emerald-700"
                >
                  View all stock →
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Medicine</th>
                      <th className="px-5 py-3 font-semibold">Category</th>
                      <th className="px-5 py-3 font-semibold">Batch No.</th>
                      <th className="px-5 py-3 font-semibold">Stock</th>
                      <th className="px-5 py-3 font-semibold">Expiry Date</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-8 text-center text-slate-400"
                        >
                          Loading inventory…
                        </td>
                      </tr>
                    ) : recentMedicines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-8 text-center text-slate-400"
                        >
                          No inventory records found for this pharmacy.
                        </td>
                      </tr>
                    ) : (
                      recentMedicines.map((medicine) => (
                        <tr
                          key={String(medicine.id)}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4 font-semibold text-slate-700">
                            {medicine.name}
                          </td>

                          <td className="px-5 py-4 text-slate-500">
                            {medicine.category}
                          </td>

                          <td className="px-5 py-4 font-mono text-xs text-slate-500">
                            {medicine.batch}
                          </td>

                          <td className="px-5 py-4 font-semibold text-slate-700">
                            {medicine.stock} units
                          </td>

                          <td className="px-5 py-4 text-slate-500">
                            {formatDate(medicine.expiry)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                medicine.status === "In Stock"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : medicine.status === "Low Stock"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {medicine.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                <p className="text-[11px] text-slate-400">
                  Showing {loading ? "..." : recentMedicines.length} recent
                  inventory records
                </p>
              </div>
            </section>

            {/* Alerts */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <section className="rounded-xl border border-amber-200/80 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50">
                    <AlertTriangle
                      size={19}
                      className="text-amber-600"
                    />
                  </div>

                  <h3 className="font-bold text-slate-800">
                    Low Stock Alert
                  </h3>

                  <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                    {lowStockItems.length} ITEMS
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-500">
                  {lowStockItems.length
                    ? "Some medicines are running low. Review stock and restock before they run out."
                    : "No low-stock alerts for this pharmacy."}
                </p>

                <button
                  onClick={() => navigate("/stock")}
                  className="mt-4 text-sm font-semibold text-amber-700 transition hover:text-amber-800 hover:underline"
                >
                  Review low stock →
                </button>
              </section>

              <section className="rounded-xl border border-rose-200/80 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50">
                    <CalendarDays
                      size={19}
                      className="text-rose-600"
                    />
                  </div>

                  <h3 className="font-bold text-slate-800">
                    Expiry Warning
                  </h3>

                  <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-700">
                    {expiryItems.length} BATCHES
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-500">
                  {expiryItems.length
                    ? "Some medicine batches are approaching their expiry dates. Review them before they become waste."
                    : "No expiry alerts returned by the current expiry report."}
                </p>

                <button
                  onClick={() => navigate("/expiry")}
                  className="mt-4 text-sm font-semibold text-rose-700 transition hover:text-rose-800 hover:underline"
                >
                  Review expiry →
                </button>
              </section>
            </div>

            {/* Footer */}
            <footer className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-200 py-5 text-xs text-slate-400 sm:flex-row">
              <p>© 2026 MediRescue. Smart Pharmacy Network.</p>

              <p className="flex items-center gap-1">
                <ShieldCheck size={14} />
                Secure Pharmacy Management
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
