
import { useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  UserCog,
  Mail,
  Phone,
  X,
  Eye,
  Pencil,
  UserCheck,
  UserX,
} from "lucide-react";

type Staff = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: "Owner" | "Manager" | "Pharmacist" | "Staff";
  pharmacy: string;
  status: "Active" | "Inactive";
  joined: string;
};

const initialStaff: Staff[] = [
  {
    id: 1,
    name: "Rahim Ahmed",
    email: "rahim@example.com",
    phone: "01712345678",
    role: "Owner",
    pharmacy: "MediCare Pharmacy",
    status: "Active",
    joined: "2026-10-12",
  },
  {
    id: 2,
    name: "Karim Hasan",
    email: "karim@example.com",
    phone: "01812345678",
    role: "Manager",
    pharmacy: "MediCare Pharmacy",
    status: "Active",
    joined: "2026-10-15",
  },
  {
    id: 3,
    name: "Nusrat Jahan",
    email: "nusrat@example.com",
    phone: "01912345678",
    role: "Pharmacist",
    pharmacy: "City Pharmacy",
    status: "Active",
    joined: "2026-10-20",
  },
  {
    id: 4,
    name: "Sabbir Hossain",
    email: "sabbir@example.com",
    phone: "01612345678",
    role: "Staff",
    pharmacy: "City Pharmacy",
    status: "Inactive",
    joined: "2026-11-01",
  },
  {
    id: 5,
    name: "Imran Chowdhury",
    email: "imran@example.com",
    phone: "01512345678",
    role: "Pharmacist",
    pharmacy: "Care Point Pharmacy",
    status: "Active",
    joined: "2026-11-05",
  },
];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  role: "Staff" as Staff["role"],
  pharmacy: "MediCare Pharmacy",
};

export default function StaffPage() {
  const [staff, setStaff] = useState(initialStaff);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Staff | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const activeCount = staff.filter((s) => s.status === "Active").length;
  const inactiveCount = staff.filter((s) => s.status === "Inactive").length;
  const pharmacistCount = staff.filter((s) => s.role === "Pharmacist").length;

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase()) ||
        s.pharmacy.toLowerCase().includes(search.toLowerCase());

      const matchesRole = roleFilter === "All" || s.role === roleFilter;
      const matchesStatus = statusFilter === "All" || s.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [staff, search, roleFilter, statusFilter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (member: Staff) => {
    setEditingId(member.id);
    setForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
      role: member.role,
      pharmacy: member.pharmacy,
    });
    setSelected(null);
    setShowModal(true);
  };

  const saveStaff = () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      alert("Please fill in all required fields.");
      return;
    }

    if (editingId !== null) {
      setStaff((prev) =>
        prev.map((s) =>
          s.id === editingId ? { ...s, ...form } : s
        )
      );
    } else {
      const newStaff: Staff = {
        id: Date.now(),
        ...form,
        status: "Active",
        joined: new Date().toISOString().slice(0, 10),
      };
      setStaff((prev) => [newStaff, ...prev]);
    }

    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const toggleStatus = (id: number) => {
    setStaff((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === "Active" ? "Inactive" : "Active" }
          : s
      )
    );

    setSelected((prev) =>
      prev?.id === id
        ? {
            ...prev,
            status: prev.status === "Active" ? "Inactive" : "Active",
          }
        : prev
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-600">
            <Users size={17} />
            Team Administration
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Staff & Role Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage pharmacy employees and their access roles.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <UserPlus size={17} />
          Add Staff Member
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Staff" value={staff.length} icon={<Users />} color="blue" />
        <StatCard title="Active Members" value={activeCount} icon={<UserCheck />} color="emerald" />
        <StatCard title="Pharmacists" value={pharmacistCount} icon={<ShieldCheck />} color="violet" />
        <StatCard title="Inactive Members" value={inactiveCount} icon={<UserX />} color="rose" />
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff, email or pharmacy..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none"
        >
          <option value="All">All Roles</option>
          <option value="Owner">Owner</option>
          <option value="Manager">Manager</option>
          <option value="Pharmacist">Pharmacist</option>
          <option value="Staff">Staff</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none"
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Staff table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">Staff Directory</h2>
          <p className="mt-1 text-xs text-slate-500">
            {filteredStaff.length} team members found
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4">Team Member</th>
                <th className="px-5 py-4">Pharmacy</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Joined</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredStaff.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 font-bold text-emerald-700">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{member.name}</p>
                        <p className="mt-1 text-xs text-slate-400">{member.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{member.pharmacy}</td>
                  <td className="px-5 py-4"><RoleBadge role={member.role} /></td>
                  <td className="px-5 py-4 text-slate-500">{member.joined}</td>
                  <td className="px-5 py-4"><StatusBadge status={member.status} /></td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => setSelected(member)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                    >
                      <Eye size={14} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredStaff.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                    No staff members found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <UserCog className="text-emerald-600" size={21} />
          <h2 className="font-bold text-slate-900">Role Overview</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RoleInfo title="Owner" description="Full pharmacy control, staff and financial management." />
          <RoleInfo title="Manager" description="Inventory, suppliers, purchases and operational management." />
          <RoleInfo title="Pharmacist" description="Medicine, batch, stock and sales operations." />
          <RoleInfo title="Staff" description="Limited access to assigned operational tasks." />
        </div>
      </div>

      {/* Details modal */}
      {selected && (
        <Modal title="Staff Member Details" onClose={() => setSelected(null)}>
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-xl font-bold text-emerald-700">
                {selected.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <RoleBadge role={selected.role} />
              </div>
            </div>

            <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
              <Detail icon={<Mail size={16} />} label="Email" value={selected.email} />
              <Detail icon={<Phone size={16} />} label="Phone" value={selected.phone} />
              <Detail icon={<Users size={16} />} label="Pharmacy" value={selected.pharmacy} />
              <Detail icon={<ShieldCheck size={16} />} label="Role" value={selected.role} />
              <Detail icon={<UserCheck size={16} />} label="Status" value={selected.status} />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => openEditModal(selected)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={16} />
                Edit Member
              </button>
              <button
                onClick={() => toggleStatus(selected.id)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                  selected.status === "Active"
                    ? "border border-rose-200 text-rose-600 hover:bg-rose-50"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                }`}
              >
                {selected.status === "Active" ? <UserX size={16} /> : <UserCheck size={16} />}
                {selected.status === "Active" ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add/Edit modal */}
      {showModal && (
        <Modal
          title={editingId ? "Edit Staff Member" : "Add New Staff Member"}
          onClose={() => setShowModal(false)}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Full Name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
            <FormField label="Email Address" value={form.email} onChange={(v) => setForm({ ...form, email: v })} type="email" />
            <FormField label="Phone Number" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Staff["role"] })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              >
                <option value="Owner">Owner</option>
                <option value="Manager">Manager</option>
                <option value="Pharmacist">Pharmacist</option>
                <option value="Staff">Staff</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">Pharmacy</label>
              <select
                value={form.pharmacy}
                onChange={(e) => setForm({ ...form, pharmacy: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              >
                <option>MediCare Pharmacy</option>
                <option>City Pharmacy</option>
                <option>Care Point Pharmacy</option>
                <option>Green Life Pharmacy</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2">
            <button
              onClick={() => setShowModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              onClick={saveStaff}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {editingId ? "Save Changes" : "Add Staff"}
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
  color: "blue" | "emerald" | "violet" | "rose";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function RoleBadge({ role }: { role: Staff["role"] }) {
  const styles = {
    Owner: "bg-violet-100 text-violet-700",
    Manager: "bg-blue-100 text-blue-700",
    Pharmacist: "bg-emerald-100 text-emerald-700",
    Staff: "bg-slate-100 text-slate-600",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${styles[role]}`}>
      {role}
    </span>
  );
}

function StatusBadge({ status }: { status: Staff["status"] }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
      status === "Active"
        ? "bg-emerald-100 text-emerald-700"
        : "bg-rose-100 text-rose-700"
    }`}>
      {status}
    </span>
  );
}

function RoleInfo({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
    </div>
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

function FormField({ label, value, onChange, type = "text" }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label} *
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={`Enter ${label.toLowerCase()}`}
        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
      />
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
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
