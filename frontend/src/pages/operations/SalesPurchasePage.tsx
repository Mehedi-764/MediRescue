
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarDays,
  Eye,
  FileText,
  Plus,
  Search,
  ShoppingCart,
  TrendingUp,
  Wallet,
  X,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

type TransactionType = "SALE" | "PURCHASE";

type Medicine = {
  id: string;
  name: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
};

type Batch = {
  id: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
};

type InventoryItem = {
  id: string;
  medicineId: string;
  medicine: Medicine;
  batches: Batch[];
  totalQuantity?: number;
};

type Transaction = {
  id: string;
  pharmacyId: string;
  medicineId: string;
  batchId: string;
  type: TransactionType;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  referenceNumber?: string | null;
  notes?: string | null;
  createdAt: string;
  medicine?: Medicine;
  batch?: Batch | null;
};

type TransactionForm = {
  type: TransactionType;
  medicineId: string;
  batchId: string;
  quantity: string;
  unitPrice: string;
  referenceNumber: string;
  notes: string;
};

const emptyForm: TransactionForm = {
  type: "SALE",
  medicineId: "",
  batchId: "",
  quantity: "",
  unitPrice: "",
  referenceNumber: "",
  notes: "",
};

function getArray(response: any): any[] {
  const data = response?.data?.data ?? response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.transactions)) return data.transactions;
  return [];
}

function formatMoney(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB");
}

function SalesPurchasePage() {
  const pharmacyId = localStorage.getItem("pharmacy_id");

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [form, setForm] = useState<TransactionForm>(emptyForm);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);

  const loadData = async () => {
    if (!pharmacyId) {
      setError("No pharmacy selected. Please select a pharmacy first.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const [transactionResponse, inventoryResponse] = await Promise.all([
        api.get(`/sales-purchases/${pharmacyId}`),
        api.get(`/inventory/pharmacy/${pharmacyId}`),
      ]);

      setTransactions(getArray(transactionResponse));
      setInventory(getArray(inventoryResponse));
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Could not load sales, purchases or inventory."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [pharmacyId]);

  const sales = transactions.filter((item) => item.type === "SALE");
  const purchases = transactions.filter((item) => item.type === "PURCHASE");

  const totalRevenue = sales.reduce(
    (sum, item) => sum + Number(item.totalAmount || 0),
    0
  );

  const totalPurchaseCost = purchases.reduce(
    (sum, item) => sum + Number(item.totalAmount || 0),
    0
  );

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((item) => {
        const medicineName = item.medicine?.name || "";
        const reference = item.referenceNumber || "";
        const batchNumber = item.batch?.batchNumber || "";
        const searchText = search.toLowerCase();

        const matchesSearch =
          medicineName.toLowerCase().includes(searchText) ||
          reference.toLowerCase().includes(searchText) ||
          batchNumber.toLowerCase().includes(searchText);

        const matchesType = filter === "ALL" || item.type === filter;

        const transactionDate = item.createdAt
          ? new Date(item.createdAt).toISOString().slice(0, 10)
          : "";

        const matchesDate = !dateFilter || transactionDate === dateFilter;

        return matchesSearch && matchesType && matchesDate;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  }, [transactions, search, filter, dateFilter]);

  const selectedMedicine = inventory.find(
    (item) => item.medicineId === form.medicineId
  );

  const availableBatches = selectedMedicine?.batches || [];

  const selectedBatch = availableBatches.find(
    (batch) => batch.id === form.batchId
  );

  const openNewTransaction = (type: TransactionType) => {
    setForm({ ...emptyForm, type });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const handleMedicineChange = (medicineId: string) => {
    const medicine = inventory.find(
      (item) => item.medicineId === medicineId
    );

    const batches = medicine?.batches || [];
    const firstAvailableBatch =
      form.type === "SALE"
        ? batches.find(
            (batch) =>
              batch.quantity > 0 &&
              new Date(batch.expiryDate) > new Date()
          )
        : batches[0];

    setForm((current) => ({
      ...current,
      medicineId,
      batchId: firstAvailableBatch?.id || "",
      unitPrice: firstAvailableBatch
        ? String(
            current.type === "SALE"
              ? firstAvailableBatch.sellingPrice
              : firstAvailableBatch.purchasePrice
          )
        : "",
    }));
  };

  const handleBatchChange = (batchId: string) => {
    const batch = availableBatches.find((item) => item.id === batchId);

    setForm((current) => ({
      ...current,
      batchId,
      unitPrice: batch
        ? String(
            current.type === "SALE"
              ? batch.sellingPrice
              : batch.purchasePrice
          )
        : "",
    }));
  };

  const handleSave = async () => {
    if (!pharmacyId) {
      setError("Please select a pharmacy first.");
      return;
    }

    const quantity = Number(form.quantity);
    const unitPrice = Number(form.unitPrice);

    if (!form.medicineId || !form.batchId) {
      setError("Please select a medicine and batch.");
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Quantity must be a positive whole number.");
      return;
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setError("Unit price must be greater than zero.");
      return;
    }

    if (!selectedBatch) {
      setError("Selected batch could not be found.");
      return;
    }

    if (form.type === "SALE") {
      if (new Date(selectedBatch.expiryDate) <= new Date()) {
        setError("Cannot sell an expired batch.");
        return;
      }

      if (selectedBatch.quantity < quantity) {
        setError(
          `Insufficient stock. Available quantity: ${selectedBatch.quantity}`
        );
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await api.post("/sales-purchases", {
        pharmacyId,
        medicineId: form.medicineId,
        batchId: form.batchId,
        type: form.type,
        quantity,
        unitPrice,
        referenceNumber: form.referenceNumber.trim() || undefined,
        notes: form.notes.trim() || undefined,
      });

      setModalOpen(false);
      setForm(emptyForm);
      setSuccess(
        `${form.type === "SALE" ? "Sale" : "Purchase"} recorded successfully.`
      );

      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Failed to save transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  const totalAmount =
    Math.max(0, Number(form.quantity) || 0) *
    Math.max(0, Number(form.unitPrice) || 0);

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Operations</span>
            <span>/</span>
            <span className="text-emerald-600">Sales & Purchases</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Sales & Purchases
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Record medicine sales and purchases with automatic stock updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => openNewTransaction("PURCHASE")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <ArrowDownToLine size={17} />
            Record Purchase
          </button>

          <button
            onClick={() => openNewTransaction("SALE")}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus size={17} />
            Record Sale
          </button>
        </div>
      </div>

      {error && !modalOpen && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Sales"
          value={String(sales.length)}
          subtitle="Recorded sales transactions"
          icon={<ShoppingCart size={21} />}
          color="blue"
        />
        <SummaryCard
          title="Sales Revenue"
          value={formatMoney(totalRevenue)}
          subtitle="Total recorded sales value"
          icon={<TrendingUp size={21} />}
          color="emerald"
        />
        <SummaryCard
          title="Purchase Cost"
          value={formatMoney(totalPurchaseCost)}
          subtitle="Total recorded purchase value"
          icon={<Wallet size={21} />}
          color="amber"
        />
        <SummaryCard
          title="Total Transactions"
          value={String(transactions.length)}
          subtitle="Sales and purchases combined"
          icon={<FileText size={21} />}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-emerald-700">
                Sales Overview
              </p>
              <h2 className="mt-3 text-2xl font-bold text-slate-900">
                {formatMoney(totalRevenue)}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {sales.length} sales transactions
              </p>
            </div>
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <ArrowUpFromLine size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-700">
                Purchase Overview
              </p>
              <h2 className="mt-3 text-2xl font-bold text-slate-900">
                {formatMoney(totalPurchaseCost)}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {purchases.length} purchase transactions
              </p>
            </div>
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <ArrowDownToLine size={23} />
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 xl:flex-row xl:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Transaction History</h2>
            <p className="mt-1 text-xs text-slate-500">
              Database records for this pharmacy
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transactions..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 sm:w-56"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="ALL">All</option>
              <option value="SALE">Sale</option>
              <option value="PURCHASE">Purchase</option>
            </select>

            <div className="relative">
              <CalendarDays
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <button
              onClick={loadData}
              title="Refresh"
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Reference</th>
                <th className="px-5 py-4 font-semibold">Type</th>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">Batch</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Unit Price</th>
                <th className="px-5 py-4 font-semibold">Total</th>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-400">
                    Loading transactions...
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((item) => (
                  <tr key={item.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-700">
                      {item.referenceNumber || item.id.slice(0, 8)}
                    </td>
                    <td className="px-5 py-4">
                      <TransactionBadge type={item.type} />
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-700">
                      {item.medicine?.name || "Unknown medicine"}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.batch?.batchNumber || "—"}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.quantity}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {formatMoney(item.unitPrice)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {formatMoney(item.totalAmount)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => {
                          setSelectedTransaction(item);
                          setDetailOpen(true);
                        }}
                        title="View invoice"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-slate-400">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Record {form.type === "SALE" ? "Sale" : "Purchase"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select an existing medicine and batch
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Transaction Type
                </label>
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...emptyForm,
                      type: e.target.value as TransactionType,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="SALE">Sale</option>
                  <option value="PURCHASE">Purchase</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Medicine
                </label>
                <select
                  value={form.medicineId}
                  onChange={(e) => handleMedicineChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500"
                >
                  <option value="">Select medicine</option>
                  {inventory.map((item) => (
                    <option key={item.medicineId} value={item.medicineId}>
                      {item.medicine?.name || "Unnamed medicine"}
                      {item.medicine?.strength
                        ? ` — ${item.medicine.strength}`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Batch
                </label>
                <select
                  value={form.batchId}
                  onChange={(e) => handleBatchChange(e.target.value)}
                  disabled={!form.medicineId}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-500 disabled:bg-slate-50"
                >
                  <option value="">Select batch</option>
                  {availableBatches
                    .filter(
                      (batch) =>
                        form.type !== "SALE" ||
                        (batch.quantity > 0 &&
                          new Date(batch.expiryDate) > new Date())
                    )
                    .map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.batchNumber} — Stock: {batch.quantity} — Expires:{" "}
                        {formatDate(batch.expiryDate)}
                      </option>
                    ))}
                </select>
                {form.type === "SALE" && selectedBatch && (
                  <p className="mt-1 text-xs text-slate-500">
                    Available stock: {selectedBatch.quantity}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                    placeholder="e.g. 20"
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Unit Price (৳)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.unitPrice}
                    onChange={(e) =>
                      setForm({ ...form, unitPrice: e.target.value })
                    }
                    placeholder="e.g. 5.50"
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Reference Number (Optional)
                </label>
                <input
                  value={form.referenceNumber}
                  onChange={(e) =>
                    setForm({ ...form, referenceNumber: e.target.value })
                  }
                  placeholder="Invoice / purchase reference"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Notes (Optional)
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  rows={2}
                  placeholder="Additional transaction notes"
                  className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              {form.quantity && form.unitPrice && (
                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-xs font-medium text-emerald-700">
                    Estimated Transaction Total
                  </p>
                  <p className="mt-1 text-xl font-bold text-emerald-800">
                    {formatMoney(totalAmount)}
                  </p>
                </div>
              )}

              {error && (
                <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Transaction"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {detailOpen && selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  MediRescue
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  Transaction Invoice
                </h2>
              </div>
              <button
                onClick={() => setDetailOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 space-y-3 border-y border-dashed border-slate-200 py-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Reference</span>
                <span className="font-semibold text-slate-800">
                  {selectedTransaction.referenceNumber ||
                    selectedTransaction.id.slice(0, 8)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Type</span>
                <TransactionBadge type={selectedTransaction.type} />
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Date</span>
                <span className="font-medium text-slate-800">
                  {formatDate(selectedTransaction.createdAt)}
                </span>
              </div>
            </div>

            <div className="space-y-3 py-5">
              <div>
                <p className="text-xs text-slate-400">Medicine</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {selectedTransaction.medicine?.name || "Unknown medicine"}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="font-semibold text-slate-800">
                  Batch: {selectedTransaction.batch?.batchNumber || "—"}
                </p>
                <div className="mt-3 flex justify-between text-sm text-slate-500">
                  <span>
                    {selectedTransaction.quantity} ×{" "}
                    {formatMoney(selectedTransaction.unitPrice)}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatMoney(selectedTransaction.totalAmount)}
                  </span>
                </div>
              </div>

              {selectedTransaction.notes && (
                <div>
                  <p className="text-xs text-slate-400">Notes</p>
                  <p className="mt-1 text-sm text-slate-700">
                    {selectedTransaction.notes}
                  </p>
                </div>
              )}

              <div className="flex justify-between border-t border-slate-100 pt-4">
                <span className="font-semibold text-slate-700">
                  Total Amount
                </span>
                <span className="text-xl font-bold text-emerald-700">
                  {formatMoney(selectedTransaction.totalAmount)}
                </span>
              </div>
            </div>

            <button
              onClick={() => setDetailOpen(false)}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close Preview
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
        <div className={`rounded-xl p-3 ${colors[color]}`}>{icon}</div>
      </div>
    </div>
  );
}

function TransactionBadge({ type }: { type: TransactionType }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        type === "SALE"
          ? "bg-emerald-50 text-emerald-700"
          : "bg-blue-50 text-blue-700"
      }`}
    >
      {type === "SALE" ? "Sale" : "Purchase"}
    </span>
  );
}

export default SalesPurchasePage;
