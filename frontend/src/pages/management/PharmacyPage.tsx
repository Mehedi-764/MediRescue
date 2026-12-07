
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import {
  Building2,
  Search,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Clock3,
  Ban,
  Eye,
  X,
  Users,
  RefreshCw,
  FileText,
  Loader2,
  AlertCircle,
} from "lucide-react";

type Pharmacy = {
  id: string;
  name: string;
  owner: string;
  email: string;
  phone: string;
  address: string;
  members: number;
  status: "Verified" | "Pending" | "Suspended";
  joined: string;
  licenseNumber: string;
};

export default function PharmacyPage() {
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<Pharmacy | null>(null);

  const fetchPharmacies = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/pharmacies");

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Unable to load pharmacies."
        );
      }

      const mappedData: Pharmacy[] = response.data.data.map(
        (item: any) => ({
          id: item.id,
          name: item.name,
          owner: item.owner || "Not assigned",
          email: item.email || "",
          phone: item.phone || "",
          address: item.address || "Address not available",
          members: item.members ?? 0,
          status:
            item.status === "VERIFIED"
              ? "Verified"
              : item.status === "SUSPENDED"
              ? "Suspended"
              : "Pending",
          joined: item.joined
            ? new Date(item.joined).toLocaleDateString()
            : "N/A",
          licenseNumber: item.licenseNumber || "N/A",
        })
      );

      setPharmacies(mappedData);

      setSelected((previous) => {
        if (!previous) return null;
        return mappedData.find((p) => p.id === previous.id) || null;
      });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load pharmacy information."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const stats = useMemo(
    () => ({
      total: pharmacies.length,
      verified: pharmacies.filter((p) => p.status === "Verified").length,
      pending: pharmacies.filter((p) => p.status === "Pending").length,
      suspended: pharmacies.filter((p) => p.status === "Suspended").length,
    }),
    [pharmacies]
  );

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();

    return pharmacies.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(query) ||
        p.owner.toLowerCase().includes(query) ||
        p.address.toLowerCase().includes(query) ||
        p.licenseNumber.toLowerCase().includes(query);

      const matchesStatus =
        filter === "All" || p.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [pharmacies, search, filter]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-600">
            <Building2 size={17} />
            Network Administration
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Pharmacy Network
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage pharmacies connected to the MediRescue network.
          </p>
        </div>

        <button
          onClick={() => fetchPharmacies(true)}
          disabled={loading || refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load pharmacy network</p>
            <p className="mt-1">{error}</p>
            <button
              onClick={() => fetchPharmacies(true)}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Pharmacies"
          value={stats.total}
          icon={<Building2 />}
          color="blue"
        />

        <StatCard
          title="Verified Pharmacies"
          value={stats.verified}
          icon={<ShieldCheck />}
          color="emerald"
        />

        <StatCard
          title="Pending Verification"
          value={stats.pending}
          icon={<Clock3 />}
          color="amber"
        />

        <StatCard
          title="Suspended"
          value={stats.suspended}
          icon={<Ban />}
          color="rose"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pharmacy, owner or license..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-emerald-500"
        >
          <option value="All">All Pharmacies</option>
          <option value="Verified">Verified</option>
          <option value="Pending">Pending</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      {/* Pharmacy Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">
              Registered Pharmacies
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filtered.length} pharmacies found
            </p>
          </div>

          <Building2 className="text-slate-300" size={22} />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
            <Loader2 size={22} className="animate-spin" />
            Loading pharmacies...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Pharmacy</th>
                  <th className="px-5 py-4 font-semibold">Owner</th>
                  <th className="px-5 py-4 font-semibold">Location</th>
                  <th className="px-5 py-4 font-semibold">Members</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          <Building2 size={19} />
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {p.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {p.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {p.owner}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-700">{p.address}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {p.members}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={p.status} />
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelected(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                      >
                        <Eye size={14} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-slate-400"
                    >
                      {error
                        ? "Pharmacy data could not be loaded."
                        : "No pharmacies found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selected && (
        <Modal
          onClose={() => setSelected(null)}
          title="Pharmacy Details"
        >
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Building2 size={26} />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selected.name}
                </h3>
                <StatusBadge status={selected.status} />
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <Detail
                icon={<Users size={16} />}
                label="Owner"
                value={selected.owner}
              />

              <Detail
                icon={<Mail size={16} />}
                label="Email"
                value={selected.email || "Not provided"}
              />

              <Detail
                icon={<Phone size={16} />}
                label="Phone"
                value={selected.phone}
              />

              <Detail
                icon={<MapPin size={16} />}
                label="Address"
                value={selected.address}
              />

              <Detail
                icon={<FileText size={16} />}
                label="License"
                value={selected.licenseNumber}
              />

              <Detail
                icon={<Users size={16} />}
                label="Members"
                value={String(selected.members)}
              />

              <Detail
                icon={<Clock3 size={16} />}
                label="Joined"
                value={selected.joined}
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "emerald" | "amber" | "rose";
}) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: Pharmacy["status"] }) {
  const styles = {
    Verified: "bg-emerald-100 text-emerald-700",
    Pending: "bg-amber-100 text-amber-700",
    Suspended: "bg-rose-100 text-rose-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-slate-400">{icon}</span>
      <span className="w-20 shrink-0 text-slate-400">{label}</span>
      <span className="break-all font-medium text-slate-700">
        {value}
      </span>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {title}
          </h2>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={19} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
