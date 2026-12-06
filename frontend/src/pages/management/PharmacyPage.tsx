
import { useMemo, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Clock3,
  Ban,
  Eye,
  X,
  CheckCircle2,
  Users,
} from "lucide-react";

type Pharmacy = {
  id: number;
  name: string;
  owner: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  members: number;
  status: "Verified" | "Pending" | "Suspended";
  joined: string;
};

const initialPharmacies: Pharmacy[] = [
  {
    id: 1,
    name: "MediCare Pharmacy",
    owner: "Rahim Ahmed",
    email: "medicare@example.com",
    phone: "+880 1712-345678",
    address: "Dhanmondi 27",
    city: "Dhaka",
    members: 5,
    status: "Verified",
    joined: "2026-10-12",
  },
  {
    id: 2,
    name: "City Pharmacy",
    owner: "Karim Hasan",
    email: "city@example.com",
    phone: "+880 1812-456789",
    address: "Uttara Sector 7",
    city: "Dhaka",
    members: 3,
    status: "Verified",
    joined: "2026-10-18",
  },
  {
    id: 3,
    name: "Green Life Pharmacy",
    owner: "Nusrat Jahan",
    email: "green@example.com",
    phone: "+880 1912-567890",
    address: "Agrabad",
    city: "Chattogram",
    members: 2,
    status: "Pending",
    joined: "2026-11-20",
  },
  {
    id: 4,
    name: "Care Point Pharmacy",
    owner: "Sabbir Hossain",
    email: "carepoint@example.com",
    phone: "+880 1612-678901",
    address: "Zindabazar",
    city: "Sylhet",
    members: 4,
    status: "Verified",
    joined: "2026-11-02",
  },
  {
    id: 5,
    name: "Health Plus",
    owner: "Imran Chowdhury",
    email: "healthplus@example.com",
    phone: "+880 1512-789012",
    address: "Mirpur 10",
    city: "Dhaka",
    members: 0,
    status: "Suspended",
    joined: "2026-09-15",
  },
];

export default function PharmacyPage() {
  const [pharmacies, setPharmacies] = useState(initialPharmacies);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<Pharmacy | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    name: "",
    owner: "",
    email: "",
    phone: "",
    address: "",
    city: "",
  });

  const stats = {
    total: pharmacies.length,
    verified: pharmacies.filter((p) => p.status === "Verified").length,
    pending: pharmacies.filter((p) => p.status === "Pending").length,
    suspended: pharmacies.filter((p) => p.status === "Suspended").length,
  };

  const filtered = useMemo(() => {
    return pharmacies.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.owner.toLowerCase().includes(search.toLowerCase()) ||
        p.city.toLowerCase().includes(search.toLowerCase());

      const matchesStatus = filter === "All" || p.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [pharmacies, search, filter]);

  const updateStatus = (id: number, status: Pharmacy["status"]) => {
    setPharmacies((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status } : p))
    );
    setSelected((prev) =>
      prev?.id === id ? { ...prev, status } : prev
    );
  };

  const addPharmacy = () => {
    if (
      !form.name.trim() ||
      !form.owner.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.city.trim()
    ) {
      alert("Please fill in all required fields.");
      return;
    }

    const newPharmacy: Pharmacy = {
      id: Date.now(),
      ...form,
      address: form.address || "Address not provided",
      members: 1,
      status: "Pending",
      joined: new Date().toISOString().slice(0, 10),
    };

    setPharmacies((prev) => [newPharmacy, ...prev]);
    setForm({
      name: "",
      owner: "",
      email: "",
      phone: "",
      address: "",
      city: "",
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6 pb-8">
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
          onClick={() => setShowAdd(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus size={17} />
          Add Pharmacy
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Pharmacies" value={stats.total} icon={<Building2 />} color="blue" />
        <StatCard title="Verified Pharmacies" value={stats.verified} icon={<ShieldCheck />} color="emerald" />
        <StatCard title="Pending Verification" value={stats.pending} icon={<Clock3 />} color="amber" />
        <StatCard title="Suspended" value={stats.suspended} icon={<Ban />} color="rose" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pharmacy, owner or city..."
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

      {/* Pharmacy table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">Registered Pharmacies</h2>
            <p className="mt-1 text-xs text-slate-500">
              {filtered.length} pharmacies found
            </p>
          </div>
          <Building2 className="text-slate-300" size={22} />
        </div>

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
                        <p className="font-semibold text-slate-800">{p.name}</p>
                        <p className="mt-1 text-xs text-slate-400">{p.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">{p.owner}</td>
                  <td className="px-5 py-4">
                    <p className="text-slate-700">{p.city}</p>
                    <p className="mt-1 text-xs text-slate-400">{p.address}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{p.members}</td>
                  <td className="px-5 py-4"><StatusBadge status={p.status} /></td>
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
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No pharmacies found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Modal */}
      {selected && (
        <Modal onClose={() => setSelected(null)} title="Pharmacy Details">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Building2 size={26} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <StatusBadge status={selected.status} />
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <Detail icon={<Users size={16} />} label="Owner" value={selected.owner} />
              <Detail icon={<Mail size={16} />} label="Email" value={selected.email} />
              <Detail icon={<Phone size={16} />} label="Phone" value={selected.phone} />
              <Detail icon={<MapPin size={16} />} label="Location" value={`${selected.address}, ${selected.city}`} />
              <Detail icon={<Users size={16} />} label="Members" value={String(selected.members)} />
              <Detail icon={<Clock3 size={16} />} label="Joined" value={selected.joined} />
            </div>

            <div className="flex flex-wrap gap-2">
              {selected.status !== "Verified" && (
                <button
                  onClick={() => updateStatus(selected.id, "Verified")}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 size={16} />
                  Verify Pharmacy
                </button>
              )}

              {selected.status !== "Suspended" && (
                <button
                  onClick={() => updateStatus(selected.id, "Suspended")}
                  className="flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Ban size={16} />
                  Suspend
                </button>
              )}

              {selected.status === "Suspended" && (
                <button
                  onClick={() => updateStatus(selected.id, "Pending")}
                  className="rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                >
                  Restore to Pending
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Add Pharmacy Modal */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)} title="Register New Pharmacy">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { key: "name", label: "Pharmacy Name", required: true },
              { key: "owner", label: "Owner Name", required: true },
              { key: "email", label: "Email Address", required: true },
              { key: "phone", label: "Phone Number", required: true },
              { key: "address", label: "Street Address", required: false },
              { key: "city", label: "City", required: true },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  {field.label}{field.required ? " *" : ""}
                </label>
                <input
                  required={field.required}
                  type={field.key === "email" ? "email" : "text"}
                  value={form[field.key as keyof typeof form]}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={`Enter ${field.label.toLowerCase()}`}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>
            ))}
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              onClick={addPharmacy}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Register Pharmacy
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: {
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
        <div className={`rounded-xl p-2.5 ${styles[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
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
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>
      {status}
    </span>
  );
}

function Detail({ icon, label, value }: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-slate-400">{icon}</span>
      <span className="w-20 text-slate-400">{label}</span>
      <span className="font-medium text-slate-700">{value}</span>
    </div>
  );
}

function Modal({ title, onClose, children }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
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
