
import { useState } from "react";
import {
  Activity,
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
  Settings,
  ShoppingCart,
  Truck,
  Users,
  BrainCircuit,
  X,
} from "lucide-react";

import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { UserCircle } from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Analytics", path: "/analytics", icon: Activity },
      { label: "Demand Forecast", path: "/forecast", icon: BrainCircuit}
    ],
  },
  {
    title: "INVENTORY",
    items: [
      { label: "Medicines", path: "/medicines", icon: Package },
      { label: "Stock Management", path: "/stock", icon: Boxes },
      { label: "Expiry Tracking", path: "/expiry", icon: CalendarDays },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Stock Transfers", path: "/transfers", icon: Truck },
      { label: "Sales & Purchases", path: "/sales-purchases", icon: ShoppingCart },
      { label: "Suppliers", path: "/suppliers", icon: Building2 },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { label: "Pharmacies", path: "/pharmacies", icon: Building2 },
      { label: "Staff & Users", path: "/staff", icon: Users },
      { label: "Reports", path: "/reports", icon: ClipboardList },
    ],
  },
];


function MainLayout() {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("medirescue_user") || "{}"
  );

  const handleLogout = () => {
  localStorage.removeItem("medirescue_token");
  localStorage.removeItem("medirescue_user");
  localStorage.removeItem("pharmacy_id");
  localStorage.removeItem("medirescue_pharmacy_id");

  navigate("/login", { replace: true });
};
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();

  const currentPage =
    navigation.flatMap((group) => group.items).find(
      (item) => item.path === location.pathname
    )?.label || "Settings";

  const Sidebar = () => (
    <aside className="flex h-full flex-col bg-[#101c2c] text-white">
      <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500">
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

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                        isActive
                          ? "bg-emerald-500/15 font-semibold text-emerald-400"
                          : "text-slate-400 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Icon size={18} />
                    {item.label}

                    {item.label === "Stock Transfers" && (
                      <span className="ml-auto rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white">
                        3
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              isActive
                ? "text-emerald-400"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>

        <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-sm font-bold text-emerald-400">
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
            className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition">
            <LogOut size={17} />
         </button>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fa]">
      <div className="flex min-h-screen">
        <div className="hidden w-[260px] shrink-0 lg:block">
          <div className="sticky top-0 h-screen">
            <Sidebar />
          </div>
        </div>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/50"
            />
            <div className="relative h-full w-[280px]">
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 z-10 text-white"
              >
                <X />
              </button>
              <Sidebar />
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              >
                <Menu size={22} />
              </button>

              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  {currentPage}
                </h2>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Manage your pharmacy operations
                </p>
              </div>
            </div>

             <div className="flex items-center gap-3">
  <button
    onClick={() => navigate("/notifications")}
    title="Notifications"
    aria-label="Open notifications"
    className="relative rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
  >
    <Bell size={19} />
  </button>

  <div className="relative">
    <button
      onClick={() => setUserMenuOpen(!userMenuOpen)}
      aria-expanded={userMenuOpen}
      className="flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-slate-50"
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
        {user.fullName?.charAt(0)?.toUpperCase() || "U"}
      </div>

      <div className="hidden text-left sm:block">
        <p className="text-xs font-semibold text-slate-800">
          {user.fullName || "User"}
        </p>
        <p className="text-[10px] text-slate-400">
          Pharmacy Member
        </p>
      </div>

      <ChevronDown size={15} className="text-slate-400" />
    </button>

    {userMenuOpen && (
      <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-lg">
        <button
          onClick={() => {
            setUserMenuOpen(false);
            navigate("/settings");
          }}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          <UserCircle size={17} />
          Account Settings
        </button>

        <button
          onClick={() => {
            setUserMenuOpen(false);
            handleLogout();
          }}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50"
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    )}
  </div>
</div>
          </header>

          <div className="p-4 sm:p-7">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
