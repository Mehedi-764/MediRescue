
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Pill,
  Package,
  AlertTriangle,
  X,
  Pencil,
  Trash2,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

type Medicine = {
  id: string;
  name: string;
  genericName: string;
  brandName?: string | null;
  strength: string;
  dosageForm: string;
  category: string;
  manufacturer: string;
  description?: string | null;
  isActive: boolean;
};

type MedicineForm = {
  name: string;
  genericName: string;
  brandName: string;
  strength: string;
  dosageForm: string;
  category: string;
  manufacturer: string;
  description: string;
};

const emptyForm: MedicineForm = {
  name: "",
  genericName: "",
  brandName: "",
  strength: "",
  dosageForm: "Tablet",
  category: "Pain Relief",
  manufacturer: "",
  description: "",
};

const categories = [
  "Pain Relief",
  "Gastric",
  "Vitamin",
  "Antibiotic",
  "Antihistamine",
  "Other",
];

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong."
  );
}

function MedicinePage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingMedicine, setEditingMedicine] =
    useState<Medicine | null>(null);

  const [form, setForm] = useState<MedicineForm>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD MEDICINES FROM DATABASE
  const loadMedicines = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/medicines");

      const data = response.data?.data;

      setMedicines(
        Array.isArray(data)
          ? data
          : Array.isArray(response.data)
            ? response.data
            : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMedicines();
  }, [loadMedicines]);

  // SEARCH AND FILTER
  const filteredMedicines = useMemo(() => {
    const query = search.trim().toLowerCase();

    return medicines.filter((medicine) => {
      const matchesSearch =
        medicine.name.toLowerCase().includes(query) ||
        medicine.genericName.toLowerCase().includes(query) ||
        (medicine.brandName || "").toLowerCase().includes(query) ||
        medicine.manufacturer.toLowerCase().includes(query);

      const matchesCategory =
        category === "All" ||
        medicine.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [medicines, search, category]);

  // DASHBOARD STATISTICS
  const activeCount = medicines.filter(
    (medicine) => medicine.isActive
  ).length;

  const categoryCount = new Set(
    medicines.map((medicine) => medicine.category)
  ).size;

  // OPEN ADD MODAL
  function openAddModal() {
    setEditingMedicine(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowModal(true);
  }

  // OPEN EDIT MODAL
  function openEditModal(medicine: Medicine) {
    setEditingMedicine(medicine);

    setForm({
      name: medicine.name,
      genericName: medicine.genericName,
      brandName: medicine.brandName || "",
      strength: medicine.strength,
      dosageForm: medicine.dosageForm,
      category: medicine.category,
      manufacturer: medicine.manufacturer,
      description: medicine.description || "",
    });

    setError("");
    setSuccess("");
    setShowModal(true);
  }

  // CREATE / UPDATE MEDICINE
  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: form.name.trim(),
      genericName: form.genericName.trim(),
      brandName: form.brandName.trim() || undefined,
      strength: form.strength.trim(),
      dosageForm: form.dosageForm.trim(),
      category: form.category.trim(),
      manufacturer: form.manufacturer.trim(),
      description: form.description.trim() || undefined,
    };

    try {
      if (editingMedicine) {
        await api.put(
          `/medicines/${editingMedicine.id}`,
          payload
        );

        setSuccess("Medicine updated successfully.");
      } else {
        await api.post("/medicines", payload);

        setSuccess("Medicine added successfully.");
      }

      setShowModal(false);
      setEditingMedicine(null);
      setForm(emptyForm);

      await loadMedicines();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // SOFT DELETE MEDICINE
  async function handleDelete(medicine: Medicine) {
    const confirmed = window.confirm(
      `Deactivate "${medicine.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(medicine.id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/medicines/${medicine.id}`);

      setSuccess(
        `${medicine.name} was deactivated successfully.`
      );

      await loadMedicines();

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Medicine Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your pharmacy medicine catalog and product information.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void loadMedicines()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus size={17} />
            Add Medicine
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}
      {error && !showModal && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Medicines",
            value: medicines.length,
            icon: Pill,
            color: "text-blue-600 bg-blue-50",
          },
          {
            label: "Active Medicines",
            value: activeCount,
            icon: Package,
            color: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Categories",
            value: categoryCount,
            icon: AlertTriangle,
            color: "text-violet-600 bg-violet-50",
          },
          {
            label: "Inactive Medicines",
            value: medicines.length - activeCount,
            icon: Trash2,
            color: "text-rose-600 bg-rose-50",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {item.label}
                </p>

                <div className={`rounded-lg p-2.5 ${item.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-4 text-2xl font-bold text-slate-900">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* MEDICINE TABLE */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">
              Medicine Catalog
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              {filteredMedicines.length} medicines found
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">

            {/* SEARCH */}
            <div className="flex min-w-[190px] flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 sm:flex-none">
              <Search size={17} className="text-slate-400" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            {/* CATEGORY FILTER */}
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none"
            >
              <option>All</option>

              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">

            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-4">Medicine</th>
                <th className="px-5 py-4">Strength / Form</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Manufacturer</th>
                <th className="px-5 py-4">Brand</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    Loading medicines...
                  </td>
                </tr>
              ) : (
                filteredMedicines.map((medicine) => (
                  <tr
                    key={medicine.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {medicine.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {medicine.genericName}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <p className="font-medium">
                        {medicine.strength}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {medicine.dosageForm}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {medicine.category}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {medicine.manufacturer}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {medicine.brandName || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          medicine.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {medicine.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">

                        <button
                          onClick={() => openEditModal(medicine)}
                          title="Edit medicine"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => void handleDelete(medicine)}
                          disabled={deletingId === medicine.id}
                          title="Deactivate medicine"
                          className="rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredMedicines.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    {medicines.length === 0
                      ? "No medicines in the catalog yet. Click Add Medicine to create one."
                      : "No medicines found. Try another search or category."}
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      </section>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">

          <div className="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingMedicine
                    ? "Edit Medicine"
                    : "Add New Medicine"}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Enter the medicine catalog information below.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Medicine Name *
                  </label>

                  <input
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    placeholder="e.g. Napa"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Generic Name *
                  </label>

                  <input
                    required
                    minLength={2}
                    value={form.genericName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        genericName: e.target.value,
                      })
                    }
                    placeholder="e.g. Paracetamol"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Brand Name
                  </label>

                  <input
                    value={form.brandName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        brandName: e.target.value,
                      })
                    }
                    placeholder="e.g. Beximco"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Strength *
                  </label>

                  <input
                    required
                    value={form.strength}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        strength: e.target.value,
                      })
                    }
                    placeholder="e.g. 500mg"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Dosage Form *
                  </label>

                  <select
                    required
                    value={form.dosageForm}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dosageForm: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"
                  >
                    {[
                      "Tablet",
                      "Capsule",
                      "Syrup",
                      "Suspension",
                      "Injection",
                      "Cream",
                      "Ointment",
                      "Drops",
                      "Inhaler",
                      "Other",
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Category *
                  </label>

                  <select
                    required
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none"
                  >
                    {categories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium">
                    Manufacturer *
                  </label>

                  <input
                    required
                    minLength={2}
                    value={form.manufacturer}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        manufacturer: e.target.value,
                      })
                    }
                    placeholder="e.g. Beximco Pharmaceuticals"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium">
                    Description
                  </label>

                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        description: e.target.value,
                      })
                    }
                    placeholder="Optional medicine details..."
                    className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

              </div>

              <p className="text-xs text-slate-400">
                Price and stock quantities are managed separately
                in Stock Management through inventory batches.
              </p>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingMedicine
                      ? "Update Medicine"
                      : "Save Medicine"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default MedicinePage;