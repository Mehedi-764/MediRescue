
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  MapPin,
  Package,
  Plus,
  Search,
  Send,
  X,
  XCircle,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";

type TransferStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "DISPATCHED"
  | "RECEIVED"
  | "CANCELLED";

type Pharmacy = {
  id: string;
  name: string;
  address?: string;
  location?: string;
};

type SharedStock = {
  sourcePharmacyId: string;
  pharmacy: Pharmacy;
  medicineId: string;
  medicine: {
    id: string;
    name: string;
    strength?: string;
    genericName?: string;
  };
  sourceBatchId: string;
  batchNumber: string;
  expiryDate: string;
  available: number;
  sellingPrice: number;
};

type Transfer = {
  id: string;
  sourcePharmacyId: string;
  destinationPharmacyId: string;
  medicineId: string;
  sourceBatchId: string;
  quantity: number;
  status: TransferStatus;
  notes?: string;
  requestedAt: string;
  approvedAt?: string;
  dispatchedAt?: string;
  receivedAt?: string;
  medicine?: {
    id: string;
    name: string;
    strength?: string;
    genericName?: string;
  };
  sourcePharmacy?: Pharmacy;
  destinationPharmacy?: Pharmacy;
  sourceBatch?: {
    batchNumber: string;
    expiryDate: string;
  };
};

const unwrapArray = (payload: any): any[] => {
  const root = payload?.data ?? payload;
  if (Array.isArray(root)) return root;
  if (Array.isArray(root?.data)) return root.data;
  return [];
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const statusLabels: Record<TransferStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  DISPATCHED: "Dispatched",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
};

function StockTransferPage() {
  const pharmacyId = localStorage.getItem("pharmacy_id") || "";

  const [currentPharmacy, setCurrentPharmacy] = useState<Pharmacy | null>(null);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [sharedStocks, setSharedStocks] = useState<SharedStock[]>([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [direction, setDirection] = useState("All");
  const [stockSearch, setStockSearch] = useState("");

  const [requestOpen, setRequestOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedTransfer, setSelectedTransfer] = useState<Transfer | null>(null);
  const [selectedStock, setSelectedStock] = useState<SharedStock | null>(null);

  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  const requestConfig = (selectedId: string) => ({
    headers: { "x-pharmacy-id": selectedId },
  });

  const loadData = useCallback(async () => {
    if (!pharmacyId) {
      setError("No pharmacy selected. Please select a pharmacy first.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [transferRes, stockRes, pharmacyRes] = await Promise.all([
        api.get(`/transfers/pharmacy/${pharmacyId}`),
        api.get("/transfers/shared-stock", requestConfig(pharmacyId)),
        api.get("/pharmacies/my-pharmacies"),
      ]);

      setTransfers(unwrapArray(transferRes.data));
      setSharedStocks(unwrapArray(stockRes.data));

      const pharmacies = unwrapArray(pharmacyRes.data);
      const selected = pharmacies.find(
        (item: any) => item.id === pharmacyId || item.pharmacy?.id === pharmacyId
      );

      setCurrentPharmacy(
        selected?.pharmacy || selected || {
          id: pharmacyId,
          name: "Current Pharmacy",
        }
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [pharmacyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const incoming = transfers.filter(
    (item) => item.destinationPharmacyId === pharmacyId
  );

  const pendingCount = transfers.filter(
    (item) => item.status === "PENDING"
  ).length;

  const completedCount = transfers.filter(
    (item) => item.status === "RECEIVED"
  ).length;

  const filteredTransfers = useMemo(() => {
    return transfers
      .filter((item) => {
        const searchText = search.toLowerCase();

        const medicineName = item.medicine?.name || "";
        const sourceName = item.sourcePharmacy?.name || "";
        const destinationName = item.destinationPharmacy?.name || "";

        const matchesSearch =
          item.id.toLowerCase().includes(searchText) ||
          medicineName.toLowerCase().includes(searchText) ||
          sourceName.toLowerCase().includes(searchText) ||
          destinationName.toLowerCase().includes(searchText);

        const matchesStatus =
          filter === "All" || item.status === filter;

        const matchesDirection =
          direction === "All" ||
          (direction === "Incoming" &&
            item.destinationPharmacyId === pharmacyId) ||
          (direction === "Outgoing" &&
            item.sourcePharmacyId === pharmacyId);

        return matchesSearch && matchesStatus && matchesDirection;
      })
      .sort(
        (a, b) =>
          new Date(b.requestedAt).getTime() -
          new Date(a.requestedAt).getTime()
      );
  }, [transfers, search, filter, direction, pharmacyId]);

  const filteredSharedStocks = sharedStocks.filter((stock) => {
    const query = stockSearch.toLowerCase();

    return (
      stock.medicine.name.toLowerCase().includes(query) ||
      stock.pharmacy.name.toLowerCase().includes(query) ||
      (stock.pharmacy.address || stock.pharmacy.location || "")
        .toLowerCase()
        .includes(query)
    );
  });

  const showMessage = (message: string) => {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const openRequest = (stock?: SharedStock) => {
    setSelectedStock(stock || null);
    setQuantity("");
    setNote("");
    setFormError("");
    setStockSearch("");
    setRequestOpen(true);
  };

  const createRequest = async () => {
    if (!selectedStock) {
      setFormError("Please select a shared medicine batch.");
      return;
    }

    const requestedQuantity = Number(quantity);

    if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) {
      setFormError("Enter a valid positive whole-number quantity.");
      return;
    }

    if (requestedQuantity > selectedStock.available) {
      setFormError(
        `Only ${selectedStock.available} units are currently available.`
      );
      return;
    }

    setActionLoading("create");
    setFormError("");

    try {
      await api.post(
        "/transfers",
        {
          sourcePharmacyId: selectedStock.sourcePharmacyId,
          destinationPharmacyId: pharmacyId,
          medicineId: selectedStock.medicineId,
          sourceBatchId: selectedStock.sourceBatchId,
          quantity: requestedQuantity,
          notes: note.trim() || undefined,
        },
        requestConfig(pharmacyId)
      );

      setRequestOpen(false);
      setSelectedStock(null);
      await loadData();
      showMessage("Transfer request submitted successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const performAction = async (
    transfer: Transfer,
    action: "approve" | "reject" | "dispatch" | "receive"
  ) => {
    const selectedId =
      action === "approve" || action === "reject" || action === "dispatch"
        ? transfer.sourcePharmacyId
        : transfer.destinationPharmacyId;

    const messages = {
      approve: "Transfer approved and source stock reserved.",
      reject: "Transfer request rejected.",
      dispatch: "Transfer marked as dispatched.",
      receive: "Transfer received and destination stock updated.",
    };

    setActionLoading(`${transfer.id}-${action}`);
    setError("");

    try {
      await api.patch(
        `/transfers/${transfer.id}/${action}`,
        {},
        requestConfig(selectedId)
      );

      await loadData();
      showMessage(messages[action]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(null);
    }
  };

  const openDetails = (transfer: Transfer) => {
    setSelectedTransfer(transfer);
    setDetailsOpen(true);
  };

  const formatDate = (value?: string) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-GB");
  };

  const getReference = (id: string) =>
    `TRF-${id.slice(-8).toUpperCase()}`;

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Operations</span>
            <span>/</span>
            <span className="text-emerald-600">Stock Transfers</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Stock Transfer Network
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Share medicine stock and manage pharmacy-to-pharmacy transfers.
          </p>
          {currentPharmacy && (
            <p className="mt-2 text-xs font-medium text-emerald-700">
              Active pharmacy: {currentPharmacy.name}
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            onClick={() => openRequest()}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Plus size={17} />
            New Transfer Request
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Transfers"
          value={transfers.length.toString()}
          subtitle="All recorded transfer requests"
          icon={<ArrowLeftRight size={21} />}
          color="blue"
        />
        <StatCard
          title="Incoming Requests"
          value={incoming.length.toString()}
          subtitle="Requests sent to this pharmacy"
          icon={<ArrowDownToLine size={21} />}
          color="emerald"
        />
        <StatCard
          title="Pending Requests"
          value={pendingCount.toString()}
          subtitle="Awaiting a decision"
          icon={<Clock3 size={21} />}
          color="amber"
        />
        <StatCard
          title="Completed Transfers"
          value={completedCount.toString()}
          subtitle="Successfully received"
          icon={<CheckCircle2 size={21} />}
          color="purple"
        />
      </div>

      {/* Shared Stock */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                <Package size={20} />
              </div>
              <h2 className="font-bold text-slate-900">
                Available Shared Stock
              </h2>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Browse unexpired batches shared by other pharmacies.
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={stockSearch}
              onChange={(e) => setStockSearch(e.target.value)}
              placeholder="Search medicine or pharmacy..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 sm:w-72"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredSharedStocks.map((stock) => (
            <div
              key={stock.sourceBatchId}
              className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-200 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">
                    {stock.medicine.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {stock.medicine.strength || stock.medicine.genericName || "Medicine"}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Shared
                </span>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <p className="font-medium text-slate-700">
                  {stock.pharmacy.name}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin size={13} />
                  {stock.pharmacy.address || stock.pharmacy.location || "Location not provided"}
                </p>
                <p className="text-xs text-slate-500">
                  Batch: {stock.batchNumber}
                </p>
                <p className="text-xs text-slate-500">
                  Expiry: {formatDate(stock.expiryDate)}
                </p>

                <div className="flex justify-between border-t border-slate-100 pt-3">
                  <span className="text-slate-500">Available quantity</span>
                  <span className="font-bold text-emerald-700">
                    {stock.available} units
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Selling price</span>
                  <span className="font-semibold text-slate-700">
                    ৳{Number(stock.sellingPrice).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => openRequest(stock)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Send size={15} />
                Request Stock
              </button>
            </div>
          ))}

          {!loading && filteredSharedStocks.length === 0 && (
            <div className="col-span-full py-8 text-center text-sm text-slate-400">
              No shared stock found.
            </div>
          )}

          {loading && (
            <div className="col-span-full py-8 text-center text-sm text-slate-400">
              Loading shared stock...
            </div>
          )}
        </div>
      </section>

      {/* Transfer History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 xl:flex-row xl:items-center">
          <div>
            <h2 className="font-bold text-slate-900">Transfer Management</h2>
            <p className="mt-1 text-xs text-slate-500">
              Track incoming and outgoing medicine transfers.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transfers..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 sm:w-52"
              />
            </div>

            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="All">All Directions</option>
              <option value="Incoming">Incoming</option>
              <option value="Outgoing">Outgoing</option>
            </select>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="All">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="RECEIVED">Received</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">Reference</th>
                <th className="px-5 py-4 font-semibold">Medicine</th>
                <th className="px-5 py-4 font-semibold">From</th>
                <th className="px-5 py-4 font-semibold">To</th>
                <th className="px-5 py-4 font-semibold">Quantity</th>
                <th className="px-5 py-4 font-semibold">Date</th>
                <th className="px-5 py-4 font-semibold">Status</th>
                <th className="px-5 py-4 font-semibold">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredTransfers.map((item) => (
                <tr key={item.id} className="transition hover:bg-slate-50/70">
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-slate-700">
                    {getReference(item.id)}
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-800">
                      {item.medicine?.name || "Unknown medicine"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.medicine?.strength || item.medicine?.genericName || ""}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.sourcePharmacy?.name || "—"}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {item.destinationPharmacy?.name || "—"}
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-700">
                    {item.quantity} units
                  </td>
                  <td className="px-5 py-4 text-slate-500">
                    {formatDate(item.requestedAt)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openDetails(item)}
                        title="View details"
                        className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Eye size={16} />
                      </button>

                      {item.status === "PENDING" &&
                        item.sourcePharmacyId === pharmacyId && (
                          <>
                            <ActionButton
                              title="Approve"
                              loading={actionLoading === `${item.id}-approve`}
                              onClick={() => performAction(item, "approve")}
                              className="text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check size={17} />
                            </ActionButton>
                            <ActionButton
                              title="Reject"
                              loading={actionLoading === `${item.id}-reject`}
                              onClick={() => performAction(item, "reject")}
                              className="text-rose-500 hover:bg-rose-50"
                            >
                              <X size={17} />
                            </ActionButton>
                          </>
                        )}

                      {item.status === "APPROVED" &&
                        item.sourcePharmacyId === pharmacyId && (
                          <ActionButton
                            title="Mark as dispatched"
                            loading={actionLoading === `${item.id}-dispatch`}
                            onClick={() => performAction(item, "dispatch")}
                            className="text-blue-600 hover:bg-blue-50"
                          >
                            <ArrowUpFromLine size={17} />
                          </ActionButton>
                        )}

                      {item.status === "DISPATCHED" &&
                        item.destinationPharmacyId === pharmacyId && (
                          <ActionButton
                            title="Confirm receipt"
                            loading={actionLoading === `${item.id}-receive`}
                            onClick={() => performAction(item, "receive")}
                            className="text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle2 size={17} />
                          </ActionButton>
                        )}
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && filteredTransfers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    No transfer records found.
                  </td>
                </tr>
              )}

              {loading && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                    Loading transfer records...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Showing {filteredTransfers.length} of {transfers.length} transfer records
        </div>
      </section>

      {/* New Request Modal */}
      {requestOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  New Stock Transfer Request
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select shared stock from another pharmacy.
                </p>
              </div>
              <button
                onClick={() => setRequestOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            {!selectedStock ? (
              <div className="mt-5">
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Search Shared Stock
                </label>
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder="Medicine or pharmacy name..."
                    className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
                  {filteredSharedStocks.map((stock) => (
                    <button
                      key={stock.sourceBatchId}
                      onClick={() => {
                        setSelectedStock(stock);
                        setFormError("");
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">
                          {stock.medicine.name}
                          {stock.medicine.strength
                            ? ` (${stock.medicine.strength})`
                            : ""}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {stock.pharmacy.name} · Batch {stock.batchNumber}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-emerald-700">
                          {stock.available}
                        </p>
                        <p className="text-xs text-slate-400">units</p>
                      </div>
                    </button>
                  ))}

                  {filteredSharedStocks.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-400">
                      No shared stock found.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl bg-emerald-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Selected medicine
                  </p>
                  <h3 className="mt-2 font-bold text-slate-900">
                    {selectedStock.medicine.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Source: {selectedStock.pharmacy.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Batch: {selectedStock.batchNumber} · Available: {selectedStock.available}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Expiry: {formatDate(selectedStock.expiryDate)}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedStock(null)}
                  className="text-sm font-semibold text-emerald-700 hover:underline"
                >
                  ← Choose another batch
                </button>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Requested Quantity
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedStock.available}
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="Enter quantity"
                    className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Request Note
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Explain why you need this stock..."
                    rows={3}
                    className="w-full resize-none rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>

                {formError && (
                  <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-600">
                    {formError}
                  </p>
                )}

                <button
                  onClick={createRequest}
                  disabled={actionLoading === "create"}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Send size={16} />
                  {actionLoading === "create" ? "Submitting..." : "Submit Transfer Request"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transfer Details Modal */}
      {detailsOpen && selectedTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  Transfer Details
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  {getReference(selectedTransfer.id)}
                </h2>
              </div>
              <button
                onClick={() => setDetailsOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white p-3 text-emerald-600 shadow-sm">
                  <Package size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {selectedTransfer.medicine?.name || "Unknown medicine"}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {selectedTransfer.medicine?.strength || ""}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
                <div>
                  <p className="text-xs text-slate-400">Quantity</p>
                  <p className="mt-1 font-bold text-slate-800">
                    {selectedTransfer.quantity} units
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Request Date</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(selectedTransfer.requestedAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Batch Number</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {selectedTransfer.sourceBatch?.batchNumber || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Batch Expiry</p>
                  <p className="mt-1 font-semibold text-slate-800">
                    {formatDate(selectedTransfer.sourceBatch?.expiryDate)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <p className="text-xs text-slate-400">From Pharmacy</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {selectedTransfer.sourcePharmacy?.name || "—"}
                </p>
              </div>

              <div className="flex items-center gap-2 text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <ArrowLeftRight size={17} />
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div>
                <p className="text-xs text-slate-400">To Pharmacy</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {selectedTransfer.destinationPharmacy?.name || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-400">Request Note</p>
                <p className="mt-1 text-sm text-slate-700">
                  {selectedTransfer.notes || "No additional note."}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-semibold text-slate-700">
                  Current Status
                </span>
                <StatusBadge status={selectedTransfer.status} />
              </div>
            </div>

            <button
              onClick={() => setDetailsOpen(false)}
              className="mt-5 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionButton({
  title,
  loading,
  onClick,
  className,
  children,
}: {
  title: string;
  loading: boolean;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      title={title}
      className={`rounded-lg p-2 disabled:opacity-40 ${className}`}
    >
      {loading ? <RefreshCw size={16} className="animate-spin" /> : children}
    </button>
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
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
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

function StatusBadge({ status }: { status: TransferStatus }) {
  const styles: Record<TransferStatus, string> = {
    PENDING: "bg-amber-50 text-amber-700",
    APPROVED: "bg-blue-50 text-blue-700",
    REJECTED: "bg-rose-50 text-rose-700",
    DISPATCHED: "bg-violet-50 text-violet-700",
    RECEIVED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-slate-100 text-slate-600",
  };

  const icons: Record<TransferStatus, React.ReactNode> = {
    PENDING: <Clock3 size={12} />,
    APPROVED: <Check size={12} />,
    REJECTED: <XCircle size={12} />,
    DISPATCHED: <ArrowUpFromLine size={12} />,
    RECEIVED: <CheckCircle2 size={12} />,
    CANCELLED: <XCircle size={12} />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      {icons[status]}
      {statusLabels[status]}
    </span>
  );
}

export default StockTransferPage;
