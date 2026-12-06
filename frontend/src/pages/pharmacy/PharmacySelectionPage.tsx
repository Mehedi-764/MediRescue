
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  MapPin,
  Phone,
  ArrowRight,
  Loader2,
  Plus,
  Mail,
  FileText,
  LogOut,
} from "lucide-react";
import api from "../../services/api";

interface Pharmacy {
  id: string;
  name: string;
  licenseNumber: string;
  address: string;
  phone: string;
  email: string | null;
  verificationStatus: string;
  role: string;
  membershipId: string;
}

function PharmacySelectionPage() {
  const navigate = useNavigate();

  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    licenseNumber: "",
    address: "",
    phone: "",
    email: "",
  });

  const fetchPharmacies = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/pharmacies/my-pharmacies");

      if (response.data.success) {
        setPharmacies(response.data.data || []);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        "Unable to load your pharmacies."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const selectPharmacy = (pharmacy: Pharmacy) => {
    localStorage.setItem("pharmacy_id", pharmacy.id);
    localStorage.removeItem("medirescue_pharmacy_id");
    navigate("/dashboard", { replace: true });
  };

  const handleCreatePharmacy = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setError("");
    setCreating(true);

    try {
      const response = await api.post("/pharmacies/register", {
        name: form.name.trim(),
        licenseNumber: form.licenseNumber.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
      });

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Pharmacy registration failed."
        );
      }

      const pharmacy = response.data.data;

      // Automatically select the newly created pharmacy.
      localStorage.setItem("pharmacy_id", pharmacy.id);
      localStorage.removeItem("medirescue_pharmacy_id");

      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to register pharmacy. Please try again."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("medirescue_token");
    localStorage.removeItem("medirescue_user");
    localStorage.removeItem("pharmacy_id");
    localStorage.removeItem("medirescue_pharmacy_id");

    navigate("/login", { replace: true });
  };

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <div className="min-h-screen bg-[#0B1120] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">

        <div className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">
              Medi<span className="text-emerald-400">Rescue</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Pharmacy Management Network
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-rose-500 hover:text-rose-400"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>

        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
            <Building2 size={32} />
          </div>

          <h1 className="text-3xl font-bold">
            Select Your Pharmacy
          </h1>

          <p className="mt-3 text-slate-400">
            Choose a pharmacy or register a new pharmacy to continue.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
            <Loader2 className="animate-spin" />
            Loading your pharmacies...
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {pharmacies.length > 0 && (
              <div className="mb-8 grid gap-5 md:grid-cols-2">
                {pharmacies.map((pharmacy) => (
                  <button
                    key={pharmacy.id}
                    onClick={() => selectPharmacy(pharmacy)}
                    className="group rounded-2xl border border-slate-700 bg-[#111C30] p-6 text-left transition hover:border-emerald-500 hover:bg-[#16243A]"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                        <Building2 size={24} />
                      </div>

                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                        {pharmacy.role}
                      </span>
                    </div>

                    <h2 className="mt-5 text-xl font-semibold">
                      {pharmacy.name}
                    </h2>

                    <p className="mt-2 text-sm text-slate-400">
                      License: {pharmacy.licenseNumber}
                    </p>

                    <div className="mt-4 space-y-2 text-sm text-slate-400">
                      <p className="flex items-center gap-2">
                        <MapPin size={16} />
                        {pharmacy.address}
                      </p>

                      <p className="flex items-center gap-2">
                        <Phone size={16} />
                        {pharmacy.phone}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-700 pt-4 text-emerald-400">
                      <span className="text-sm font-medium">
                        Enter Pharmacy
                      </span>
                      <ArrowRight
                        size={18}
                        className="transition group-hover:translate-x-1"
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="mx-auto max-w-2xl rounded-2xl border border-slate-700 bg-[#111C30] p-6 sm:p-8">
              {!showForm ? (
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                    <Plus size={25} />
                  </div>

                  <h2 className="mt-4 text-xl font-semibold">
                    {pharmacies.length === 0
                      ? "Register Your Pharmacy"
                      : "Add Another Pharmacy"}
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Create a pharmacy account and manage its inventory,
                    medicines and operations.
                  </p>

                  <button
                    onClick={() => {
                      setError("");
                      setShowForm(true);
                    }}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    <Plus size={18} />
                    Create New Pharmacy
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl font-bold">
                      Pharmacy Registration
                    </h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Enter your pharmacy's official information.
                    </p>
                  </div>

                  <form
                    onSubmit={handleCreatePharmacy}
                    className="space-y-5"
                  >
                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Pharmacy Name
                      </label>
                      <div className="relative">
                        <Building2
                          size={18}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          required
                          minLength={2}
                          value={form.name}
                          onChange={(e) =>
                            updateField("name", e.target.value)
                          }
                          placeholder="Enter pharmacy name"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        License Number
                      </label>
                      <div className="relative">
                        <FileText
                          size={18}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          required
                          minLength={3}
                          value={form.licenseNumber}
                          onChange={(e) =>
                            updateField("licenseNumber", e.target.value)
                          }
                          placeholder="Enter valid license number"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Address
                      </label>
                      <div className="relative">
                        <MapPin
                          size={18}
                          className="absolute left-3 top-4 text-slate-500"
                        />
                        <textarea
                          required
                          minLength={5}
                          value={form.address}
                          onChange={(e) =>
                            updateField("address", e.target.value)
                          }
                          placeholder="Enter pharmacy address"
                          rows={3}
                          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone
                          size={18}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          required
                          minLength={8}
                          value={form.phone}
                          onChange={(e) =>
                            updateField("phone", e.target.value)
                          }
                          placeholder="Enter phone number"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Email Address (Optional)
                      </label>
                      <div className="relative">
                        <Mail
                          size={18}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          type="email"
                          value={form.email}
                          onChange={(e) =>
                            updateField("email", e.target.value)
                          }
                          placeholder="pharmacy@example.com"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row">
                      <button
                        type="button"
                        disabled={creating}
                        onClick={() => {
                          setShowForm(false);
                          setError("");
                        }}
                        className="flex-1 rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={creating}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {creating ? (
                          <>
                            <Loader2 size={18} className="animate-spin" />
                            Registering...
                          </>
                        ) : (
                          <>
                            Register Pharmacy
                            <ArrowRight size={18} />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </>
        )}

        <p className="mt-10 text-center text-xs text-slate-500">
          MediRescue · Smart Pharmacy Management System
        </p>
      </div>
    </div>
  );
}

export default PharmacySelectionPage;
