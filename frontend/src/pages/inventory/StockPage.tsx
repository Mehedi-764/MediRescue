
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  AlertTriangle,
  ArrowUpFromLine,
  Search,
  Plus,
  X,
  CheckCircle2,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

type Medicine = {
  id: string;
  name: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  category: string;
};

type Batch = {
  id: string;
  inventoryId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
};

type Inventory = {
  id: string;
  pharmacyId: string;
  medicineId: string;
  reorderLevel: number;
  isShared: boolean;
  medicine: Medicine;
  batches: Batch[];
  totalQuantity: number;
};

type BatchRow = Batch & {
  medicine: string;
  category: string;
  reorderLevel: number;
};

type BatchForm = {
  inventoryId: string;
  batchNumber: string;
  expiryDate: string;
  quantity: string;
  purchasePrice: string;
  sellingPrice: string;
};

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

function StockPage() {
  const pharmacyId = localStorage.getItem("pharmacy_id") || "";

  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [movementType, setMovementType] =
    useState<"Stock In" | "Stock Out">("Stock In");

  const [selectedBatch, setSelectedBatch] = useState("");
  const [quantity, setQuantity] = useState("");

  const [batchForm, setBatchForm] = useState<BatchForm>({
    inventoryId: "",
    batchNumber: "",
    expiryDate: "",
    quantity: "",
    purchasePrice: "",
    sellingPrice: "",
  });

  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchInventory = useCallback(async () => {
    if (!pharmacyId) {
      setPageError("No pharmacy selected. Please select a pharmacy first.");
      setLoading(false);
      return;
    }

    try {
      setPageError("");
      const response = await api.get(
        `/inventory/pharmacy/${pharmacyId}`
      );

      setInventory(response.data.data || []);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [pharmacyId]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const batches: BatchRow[] = useMemo(
    () =>
      inventory.flatMap((item) =>
        (item.batches || []).map((batch) => ({
          ...batch,
          medicine: item.medicine.name,
          category: `${item.medicine.strength} ${item.medicine.dosageForm}`,
          reorderLevel: item.reorderLevel,
        }))
      ),
    [inventory]
  );

  const totalStock = inventory.reduce(
    (sum, item) => sum + (item.totalQuantity || 0),
    0
  );

  const lowStockCount = inventory.filter(
    (item) =>
      item.totalQuantity > 0 &&
      item.totalQuantity <= item.reorderLevel
  ).length;

  const outOfStockCount = inventory.filter(
    (item) => item.totalQuantity === 0
  ).length;

  const healthyCount = inventory.filter(
    (item) => item.totalQuantity > item.reorderLevel
  ).length;

  const filteredBatches = useMemo(() => {
    return batches
      .filter((batch) => {
        const matchesSearch =
          batch.medicine.toLowerCase().includes(search.toLowerCase()) ||
          batch.batchNumber.toLowerCase().includes(search.toLowerCase());

        const matchesFilter =
          filter === "All" ||
          (filter === "Low Stock" &&
            batch.quantity > 0 &&
            batch.quantity <= batch.reorderLevel) ||
          (filter === "Out of Stock" && batch.quantity === 0) ||
          (filter === "Healthy" &&
            batch.quantity > batch.reorderLevel);

        return matchesSearch && matchesFilter;
      })
      .sort(
        (a, b) =>
          new Date(a.expiryDate).getTime() -
          new Date(b.expiryDate).getTime()
      );
  }, [batches, search, filter]);

  const openModal = (type: "Stock In" | "Stock Out") => {
    setMovementType(type);
    setSelectedBatch("");
    setQuantity("");
    setModalError("");
    setSuccess("");

    setBatchForm({
      inventoryId: "",
      batchNumber: "",
      expiryDate: "",
      quantity: "",
      purchasePrice: "",
      sellingPrice: "",
    });

    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setModalError("");
  };

  const handleStockIn = async () => {
    const amount = Number(batchForm.quantity);
    const purchasePrice = Number(batchForm.purchasePrice);
    const sellingPrice = Number(batchForm.sellingPrice);

    if (!batchForm.inventoryId) {
      setModalError("Please select a medicine.");
      return;
    }

    if (!batchForm.batchNumber.trim()) {
      setModalError("Please enter a batch number.");
      return;
    }

    if (!batchForm.expiryDate) {
      setModalError("Please select an expiry date.");
      return;
    }

    if (new Date(batchForm.expiryDate) <= new Date()) {
      setModalError("Expiry date must be in the future.");
      return;
    }

    if (!Number.isInteger(amount) || amount < 0) {
      setModalError("Enter a valid whole-number quantity.");
      return;
    }

    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      setModalError("Enter a valid purchase price.");
      return;
    }

    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      setModalError("Enter a valid selling price.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      await api.post("/batches", {
        inventoryId: batchForm.inventoryId,
        batchNumber: batchForm.batchNumber.trim(),
        expiryDate: new Date(batchForm.expiryDate).toISOString(),
        quantity: amount,
        purchasePrice,
        sellingPrice,
      });

      setModalOpen(false);
      setSuccess("New medicine batch added successfully.");
      await fetchInventory();
    } catch (error) {
      setModalError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleStockOut = async () => {
    const amount = Number(quantity);
    const batch = batches.find((item) => item.id === selectedBatch);

    if (!batch) {
      setModalError("Please select a medicine batch.");
      return;
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      setModalError("Enter a valid positive whole number.");
      return;
    }

    if (amount > batch.quantity) {
      setModalError("Insufficient stock in this batch.");
      return;
    }

    try {
      setSaving(true);
      setModalError("");

      await api.put(`/batches/${batch.id}`, {
        quantity: batch.quantity - amount,
      });

      setModalOpen(false);
      setSuccess(`${amount} units deducted from ${batch.medicine}.`);
      await fetchInventory();
    } catch (error) {
      setModalError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const getStatus = (batch: BatchRow) => {
    if (batch.quantity === 0) return "Out of Stock";
    if (batch.quantity <= batch.reorderLevel) return "Low Stock";
    return "Healthy";
  };

  const getExpiryStatus = (expiry: string) => {
    const days =
      (new Date(expiry).getTime() - new Date().getTime()) /
      (1000 * 60 * 60 * 24);

    if (days < 0) return "Expired";
    if (days <= 90) return "Expiring Soon";
    return "Safe";
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Inventory</span>
            <span>/</span>
            <span className="text-emerald-600">Stock Management</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Stock Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor medicine quantities, batches and stock levels.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => openModal("Stock Out")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowUpFromLine size={17} />
            Stock Out
          </button>
          <button
            onClick={() => openModal("Stock In")}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus size={17} />
            Stock In
          </button>
          <button
            onClick={fetchInventory}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            title="Refresh inventory"
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {pageError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {pageError}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Stock Units"
          value={totalStock.toLocaleString()}
          subtitle="Across all medicine batches"
          icon={<Package size={21} />}
          color="blue"
        />
        <StatCard
          title="Healthy Medicines"
          value={healthyCount.toString()}
          subtitle="Stock above reorder level"
          icon={<CheckCircle2 size={21} />}
          color="emerald"
        />
        <StatCard
          title="Low Stock Medicines"
          value={lowStockCount.toString()}
          subtitle="Need restocking"
          icon={<AlertTriangle size={21} />}
          color="amber"
        />
        <StatCard
          title="Out of Stock"
          value={outOfStockCount.toString()}
          subtitle="Currently unavailable"
          icon={<TrendingDown size={21} />}
          color="rose"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Batch Inventory</h2>
            <p className="mt-1 text-xs text-slate-500">
              Live batch-wise quantity and expiry monitoring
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
                placeholder="Search medicine or batch..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 sm:w-64"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option>All</option>
              <option>Healthy</option>
              <option>Low Stock</option>
              <option>Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">Batch Number</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Reorder Level</th>
                <th className="px-5 py-4 font-semibold">Expiry Date</th>
                <th className="px-5 py-4 font-semibold">Stock Status</th>
                <th className="px-5 py-4 font-semibold">Expiry Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Loading inventory...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredBatches.map((batch) => (
                    <tr
                      key={batch.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {batch.medicine}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {batch.category}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-mono text-xs text-slate-600">
                        {batch.batchNumber}
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {batch.quantity.toLocaleString()} pcs
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {batch.reorderLevel} pcs
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {new Date(batch.expiryDate).toLocaleDateString("en-GB")}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={getStatus(batch)} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={getExpiryStatus(batch.expiryDate)} />
                      </td>
                    </tr>
                  ))}

                  {filteredBatches.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        {batches.length === 0
                          ? "No batches found. Use Stock In to add your first batch."
                          : "No matching stock batches found."}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredBatches.length} of {batches.length} batches
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">Stock Management Notes</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Stock In creates a new medicine batch. Stock Out deducts quantity
          from the selected batch. All quantity changes are saved to the
          pharmacy database.
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Stock movement history will be available when transaction history
          is connected to this page.
        </p>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-6 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {movementType}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {movementType === "Stock In"
                    ? "Add a new medicine batch to inventory."
                    : "Deduct quantity from an existing batch."}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            {movementType === "Stock In" ? (
              <div className="space-y-4">
                <FormField label="Select Medicine">
                  <select
                    value={batchForm.inventoryId}
                    onChange={(e) =>
                      setBatchForm({
                        ...batchForm,
                        inventoryId: e.target.value,
                      })
                    }
                    className="form-input"
                  >
                    <option value="">Choose a medicine</option>
                    {inventory.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.medicine.name} — {item.medicine.strength}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Batch Number">
                  <input
                    value={batchForm.batchNumber}
                    onChange={(e) =>
                      setBatchForm({
                        ...batchForm,
                        batchNumber: e.target.value,
                      })
                    }
                    placeholder="e.g. NP-2026-001"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Expiry Date">
                  <input
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={batchForm.expiryDate}
                    onChange={(e) =>
                      setBatchForm({
                        ...batchForm,
                        expiryDate: e.target.value,
                      })
                    }
                    className="form-input"
                  />
                </FormField>

                <FormField label="Quantity">
                  <input
                    type="number"
                    min="0"
                    value={batchForm.quantity}
                    onChange={(e) =>
                      setBatchForm({
                        ...batchForm,
                        quantity: e.target.value,
                      })
                    }
                    placeholder="Enter quantity"
                    className="form-input"
                  />
                </FormField>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Purchase Price">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={batchForm.purchasePrice}
                      onChange={(e) =>
                        setBatchForm({
                          ...batchForm,
                          purchasePrice: e.target.value,
                        })
                      }
                      placeholder="0.00"
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Selling Price">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={batchForm.sellingPrice}
                      onChange={(e) =>
                        setBatchForm({
                          ...batchForm,
                          sellingPrice: e.target.value,
                        })
                      }
                      placeholder="0.00"
                      className="form-input"
                    />
                  </FormField>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <FormField label="Select Batch">
                  <select
                    value={selectedBatch}
                    onChange={(e) => setSelectedBatch(e.target.value)}
                    className="form-input"
                  >
                    <option value="">Choose a medicine batch</option>
                    {batches
                      .filter((batch) => batch.quantity > 0)
                      .map((batch) => (
                        <option key={batch.id} value={batch.id}>
                          {batch.medicine} — {batch.batchNumber} (Available:{" "}
                          {batch.quantity})
                        </option>
                      ))}
                  </select>
                </FormField>

                <FormField label="Quantity">
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Enter quantity"
                    className="form-input"
                  />
                </FormField>
              </div>
            )}

            {modalError && (
              <p className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
                {modalError}
              </p>
            )}

            <button
              onClick={
                movementType === "Stock In" ? handleStockIn : handleStockOut
              }
              disabled={saving}
              className="mt-6 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : `Confirm ${movementType}`}
            </button>
          </div>
        </div>
      )}

      <style>{`
        .form-input {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          background: white;
          padding: 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        .form-input:focus {
          border-color: #10b981;
        }
      `}</style>
    </div>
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
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function StatCard({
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
  const colorClasses: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Healthy: "bg-emerald-50 text-emerald-700",
    "Low Stock": "bg-amber-50 text-amber-700",
    "Out of Stock": "bg-rose-50 text-rose-700",
    Safe: "bg-emerald-50 text-emerald-700",
    "Expiring Soon": "bg-amber-50 text-amber-700",
    Expired: "bg-rose-50 text-rose-700",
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

export default StockPage;
