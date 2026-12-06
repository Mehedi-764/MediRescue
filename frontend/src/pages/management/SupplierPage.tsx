
import { useMemo, useState } from "react";
import {
  Building2,
  Search,
  Plus,
  Pencil,
  Eye,
  X,
  Phone,
  Mail,
  MapPin,
  Package,
  ShoppingCart,
  Users,
  CheckCircle2,
  Ban,
} from "lucide-react";

type Supplier = {
  id: number;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  totalPurchases: number;
  totalAmount: number;
  status: "Active" | "Inactive";
};

const initialSuppliers: Supplier[] = [
  {
    id: 1,
    name: "Square Pharmaceuticals",
    contactPerson: "Rahim Ahmed",
    phone: "01711-123456",
    email: "sales@squarepharma.com",
    address: "Mohakhali, Dhaka",
    totalPurchases: 42,
    totalAmount: 185000,
    status: "Active",
  },
  {
    id: 2,
    name: "Beximco Pharmaceuticals",
    contactPerson: "Karim Hossain",
    phone: "01812-234567",
    email: "contact@beximco.com",
    address: "Dhanmondi, Dhaka",
    totalPurchases: 35,
    totalAmount: 142500,
    status: "Active",
  },
  {
    id: 3,
    name: "Healthcare Pharma",
    contactPerson: "Nusrat Jahan",
    phone: "01913-345678",
    email: "info@healthcarepharma.com",
    address: "Tejgaon, Dhaka",
    totalPurchases: 28,
    totalAmount: 97500,
    status: "Active",
  },
  {
    id: 4,
    name: "Renata Limited",
    contactPerson: "Sabbir Khan",
    phone: "01614-456789",
    email: "sales@renata-ltd.com",
    address: "Mirpur, Dhaka",
    totalPurchases: 12,
    totalAmount: 56000,
    status: "Inactive",
  },
  {
    id: 5,
    name: "Incepta Pharmaceuticals",
    contactPerson: "Farhan Islam",
    phone: "01515-567890",
    email: "info@inceptapharma.com",
    address: "Savar, Dhaka",
    totalPurchases: 19,
    totalAmount: 82500,
    status: "Active",
  },
];

type SupplierForm = {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  status: "Active" | "Inactive";
};

const emptyForm: SupplierForm = {
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: "",
  status: "Active",
};

function SupplierPage() {
  const [suppliers, setSuppliers] =
    useState<Supplier[]>(initialSuppliers);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedSupplier, setSelectedSupplier] =
    useState<Supplier | null>(null);

  const [form, setForm] = useState<SupplierForm>(emptyForm);
  const [error, setError] = useState("");

  const activeCount = suppliers.filter(
    (supplier) => supplier.status === "Active"
  ).length;

  const inactiveCount = suppliers.filter(
    (supplier) => supplier.status === "Inactive"
  ).length;

  const totalPurchases = suppliers.reduce(
    (sum, supplier) => sum + supplier.totalPurchases,
    0
  );

  const totalAmount = suppliers.reduce(
    (sum, supplier) => sum + supplier.totalAmount,
    0
  );

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        supplier.name.toLowerCase().includes(searchText) ||
        supplier.contactPerson.toLowerCase().includes(searchText) ||
        supplier.phone.includes(searchText) ||
        supplier.email.toLowerCase().includes(searchText);

      const matchesFilter =
        filter === "All" || supplier.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [suppliers, search, filter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setForm({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      status: supplier.status,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = () => {
    if (
      !form.name.trim() ||
      !form.contactPerson.trim() ||
      !form.phone.trim() ||
      !form.email.trim() ||
      !form.address.trim()
    ) {
      setError("Please complete all fields.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (editingId !== null) {
      setSuppliers((current) =>
        current.map((supplier) =>
          supplier.id === editingId
            ? { ...supplier, ...form }
            : supplier
        )
      );
    } else {
      const newSupplier: Supplier = {
        id: Date.now(),
        ...form,
        totalPurchases: 0,
        totalAmount: 0,
      };

      setSuppliers((current) => [newSupplier, ...current]);
    }

    setModalOpen(false);
    setForm(emptyForm);
    setError("");
  };

  const toggleStatus = (supplier: Supplier) => {
    setSuppliers((current) =>
      current.map((item) =>
        item.id === supplier.id
          ? {
              ...item,
              status:
                item.status === "Active" ? "Inactive" : "Active",
            }
          : item
      )
    );

    if (selectedSupplier?.id === supplier.id) {
      setSelectedSupplier({
        ...supplier,
        status:
          supplier.status === "Active" ? "Inactive" : "Active",
      });
    }
  };

  const openDetails = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setDetailOpen(true);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Management</span>
            <span>/</span>
            <span className="text-emerald-600">Suppliers</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Supplier Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage supplier profiles and monitor purchasing relationships.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <Plus size={18} />
          Add Supplier
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Suppliers"
          value={suppliers.length.toString()}
          subtitle="Registered suppliers"
          icon={<Building2 size={21} />}
          color="blue"
        />

        <SummaryCard
          title="Active Suppliers"
          value={activeCount.toString()}
          subtitle="Currently available"
          icon={<CheckCircle2 size={21} />}
          color="emerald"
        />

        <SummaryCard
          title="Inactive Suppliers"
          value={inactiveCount.toString()}
          subtitle="Currently disabled"
          icon={<Ban size={21} />}
          color="rose"
        />

        <SummaryCard
          title="Total Purchases"
          value={totalPurchases.toString()}
          subtitle="Recorded purchase transactions"
          icon={<ShoppingCart size={21} />}
          color="amber"
        />
      </div>

      {/* Purchase Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                Total Purchase Value
              </p>
              <h2 className="mt-3 text-3xl font-bold text-slate-900">
                ৳{totalAmount.toLocaleString("en-BD")}
              </h2>
              <p className="mt-2 text-xs text-slate-400">
                Combined sample purchase value across suppliers
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
              <Package size={24} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Users size={19} className="text-blue-600" />
            <p className="text-sm font-semibold text-slate-700">
              Supplier Network
            </p>
          </div>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {activeCount}/{suppliers.length}
          </h2>

          <p className="mt-2 text-xs text-slate-400">
            Active supplier relationships
          </p>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{
                width: `${
                  suppliers.length
                    ? (activeCount / suppliers.length) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Supplier Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-slate-900">
              Registered Suppliers
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              View and manage your pharmacy suppliers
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
                placeholder="Search suppliers..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option>All</option>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Supplier</th>
                <th className="px-5 py-4 font-semibold">Contact Person</th>
                <th className="px-5 py-4 font-semibold">Phone</th>
                <th className="px-5 py-4 font-semibold">Purchases</th>
                <th className="px-5 py-4 font-semibold">Purchase Value</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredSuppliers.map((supplier) => (
                <tr
                  key={supplier.id}
                  className="transition hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {supplier.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {supplier.email}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {supplier.contactPerson}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {supplier.phone}
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-700">
                    {supplier.totalPurchases}
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-700">
                    ৳{supplier.totalAmount.toLocaleString("en-BD")}
                  </td>

                  <td className="px-5 py-4">
                    <SupplierStatus status={supplier.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openDetails(supplier)}
                        title="View details"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        onClick={() => openEditModal(supplier)}
                        title="Edit supplier"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-600"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        onClick={() => toggleStatus(supplier)}
                        title={
                          supplier.status === "Active"
                            ? "Deactivate supplier"
                            : "Activate supplier"
                        }
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-amber-50 hover:text-amber-600"
                      >
                        {supplier.status === "Active" ? (
                          <Ban size={17} />
                        ) : (
                          <CheckCircle2 size={17} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredSuppliers.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit Supplier" : "Add New Supplier"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter supplier contact and business information
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Supplier Name">
                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="Company name"
                  className="form-input"
                />
              </FormField>

              <FormField label="Contact Person">
                <input
                  value={form.contactPerson}
                  onChange={(e) =>
                    setForm({ ...form, contactPerson: e.target.value })
                  }
                  placeholder="Contact person's name"
                  className="form-input"
                />
              </FormField>

              <FormField label="Phone Number">
                <input
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="01XXXXXXXXX"
                  className="form-input"
                />
              </FormField>

              <FormField label="Email Address">
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="supplier@example.com"
                  className="form-input"
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField label="Business Address">
                  <input
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Supplier address"
                    className="form-input"
                  />
                </FormField>
              </div>

              <div className="sm:col-span-2">
                <FormField label="Supplier Status">
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "Active" | "Inactive",
                      })
                    }
                    className="form-input"
                  >
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </FormField>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                onClick={handleSave}
                className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                {editingId ? "Save Changes" : "Add Supplier"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Details Modal */}
      {detailOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                  <Building2 size={23} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    {selectedSupplier.name}
                  </h2>
                  <SupplierStatus status={selectedSupplier.status} />
                </div>
              </div>

              <button
                onClick={() => setDetailOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-5">
              <DetailRow
                icon={<Users size={17} />}
                label="Contact Person"
                value={selectedSupplier.contactPerson}
              />
              <DetailRow
                icon={<Phone size={17} />}
                label="Phone"
                value={selectedSupplier.phone}
              />
              <DetailRow
                icon={<Mail size={17} />}
                label="Email"
                value={selectedSupplier.email}
              />
              <DetailRow
                icon={<MapPin size={17} />}
                label="Address"
                value={selectedSupplier.address}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Total Purchases</p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  {selectedSupplier.totalPurchases}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Purchase Value</p>
                <p className="mt-2 text-xl font-bold text-slate-900">
                  ৳{selectedSupplier.totalAmount.toLocaleString("en-BD")}
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setDetailOpen(false);
                openEditModal(selectedSupplier);
              }}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Pencil size={16} />
              Edit Supplier
            </button>
          </div>
        </div>
      )}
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
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function SupplierStatus({ status }: { status: "Active" | "Inactive" }) {
  return (
    <span
      className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        status === "Active"
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-600"
      }`}
    >
      {status}
    </span>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-slate-400">{icon}</div>
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 text-sm font-medium text-slate-700">{value}</p>
      </div>
    </div>
  );
}

export default SupplierPage;
