
import { useEffect, useState } from "react";
import {
  User, Bell, ShieldCheck, Palette, Save, LockKeyhole,
} from "lucide-react";
import api from "../services/api";

type Profile = {
  fullName: string;
  email: string;
  phone: string;
};

type Notifications = {
  expiry: boolean;
  lowStock: boolean;
  transfers: boolean;
};

const defaultNotifications: Notifications = {
  expiry: true,
  lowStock: true,
  transfers: true,
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile>({
    fullName: "",
    email: "",
    phone: "",
  });

  const [notifications, setNotifications] =
    useState<Notifications>(defaultNotifications);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [response] = await Promise.all([
          api.get("/auth/me"),
        ]);

        const user = response.data.data;
        setProfile({
          fullName: user.fullName || "",
          email: user.email || "",
          phone: user.phone || "",
        });

        localStorage.setItem("medirescue_user", JSON.stringify(user));

        const saved = localStorage.getItem("medirescue_settings");
        if (saved) {
          const parsed = JSON.parse(saved);
          setNotifications({
            ...defaultNotifications,
            ...(parsed.notifications || {}),
          });
        }
      } catch (err: any) {
        setError(err.response?.data?.message || "Unable to load profile.");
      }
    };

    load();
  }, []);

  const saveProfile = async () => {
    setProfileMessage("");
    setError("");

    try {
      const response = await api.put("/auth/me", profile);
      const updatedUser = response.data.data;

      localStorage.setItem("medirescue_user", JSON.stringify(updatedUser));

      setProfileMessage("Profile updated successfully.");
    } catch (err: any) {
      setError(err.response?.data?.message || "Profile update failed.");
    }
  };

  const saveNotifications = () => {
    localStorage.setItem(
      "medirescue_settings",
      JSON.stringify({ notifications })
    );
    setProfileMessage("Notification preferences saved.");
  };

  const changePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordMessage("");
    setError("");

    if (passwords.newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      const response = await api.patch("/auth/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      setPasswordMessage(response.data.message);
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err: any) {
      setError(err.response?.data?.message || "Password change failed.");
    }
  };

  const notificationItems = [
    { key: "expiry" as const, label: "Medicine expiry alerts", detail: "Alerts for medicines approaching expiry." },
    { key: "lowStock" as const, label: "Low stock alerts", detail: "Alerts when inventory falls below reorder level." },
    { key: "transfers" as const, label: "Stock transfer updates", detail: "Updates about incoming and outgoing transfers." },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="mb-2 text-sm text-slate-500">System / Settings</p>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your account and pharmacy preferences.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-3">
          <User className="text-blue-600" />
          <div>
            <h2 className="font-semibold">Profile Information</h2>
            <p className="text-sm text-slate-500">Your account details</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Full Name
            <input
              required
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>

          <label className="text-sm font-medium">
            Email Address
            <input
              required
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
            />
          </label>

          <label className="text-sm font-medium sm:col-span-2">
            Phone Number
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"
              placeholder="Optional"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick={saveProfile} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
            <Save size={16} /> Save Profile
          </button>
          {profileMessage && <span className="text-sm text-emerald-600">{profileMessage}</span>}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-3">
          <Bell className="text-amber-600" />
          <div>
            <h2 className="font-semibold">Notifications</h2>
            <p className="text-sm text-slate-500">Choose your alert preferences</p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {notificationItems.map((item) => (
            <label key={item.key} className="flex cursor-pointer items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-slate-800">{item.label}</p>
                <p className="text-xs text-slate-500">{item.detail}</p>
              </div>
              <input
                type="checkbox"
                checked={notifications[item.key]}
                onChange={(e) => setNotifications({
                  ...notifications,
                  [item.key]: e.target.checked,
                })}
                className="h-4 w-4 accent-emerald-600"
              />
            </label>
          ))}
        </div>

        <button onClick={saveNotifications} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
          Save Notification Preferences
        </button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-3">
          <LockKeyhole className="text-emerald-600" />
          <div>
            <h2 className="font-semibold">Change Password</h2>
            <p className="text-sm text-slate-500">Update your account password</p>
          </div>
        </div>

        <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-2">
          <input
            required
            type="password"
            placeholder="Current password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2.5"
          />
          <input
            required
            type="password"
            minLength={8}
            placeholder="New password (8+ characters)"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2.5"
          />
          <input
            required
            type="password"
            placeholder="Confirm new password"
            value={passwords.confirmPassword}
            onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2.5"
          />
          <div className="flex items-center gap-3">
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
              Update Password
            </button>
            {passwordMessage && <span className="text-sm text-emerald-600">{passwordMessage}</span>}
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-emerald-600" />
          <div>
            <h2 className="font-semibold">Account Security</h2>
            <p className="text-sm text-slate-500">Your account is protected by authentication.</p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <Palette className="text-purple-600" />
          <div>
            <h2 className="font-semibold">Appearance</h2>
            <p className="text-sm text-slate-500">MediRescue currently uses the light theme.</p>
          </div>
        </div>
      </section>
    </div>
  );
}