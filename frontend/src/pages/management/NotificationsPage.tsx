
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  Bell,
  Check,
  CheckCheck,
  Clock3,
  Package,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";

type NotificationType =
  | "Stock"
  | "Expiry"
  | "Transfer"
  | "Sales"
  | "Purchase"
  | "System";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  date: string;
  time: string;
  read: boolean;
  important: boolean;
};

const initialNotifications: NotificationItem[] = [
  {
    id: 1,
    title: "Low Stock Alert",
    message:
      "Napa Extra stock is running low. Only 12 units remain. Consider restocking soon.",
    type: "Stock",
    date: "2026-11-29",
    time: "10:35 AM",
    read: false,
    important: true,
  },
  {
    id: 2,
    title: "New Transfer Request",
    message:
      "City Pharmacy has requested 30 units of Napa Extra. Review the incoming request.",
    type: "Transfer",
    date: "2026-11-29",
    time: "09:50 AM",
    read: false,
    important: true,
  },
  {
    id: 3,
    title: "Medicine Expiry Warning",
    message:
      "A batch of Seclo 20mg will expire within 30 days. Please review the batch.",
    type: "Expiry",
    date: "2026-11-29",
    time: "09:15 AM",
    read: false,
    important: true,
  },
  {
    id: 4,
    title: "Transfer Approved",
    message:
      "Your transfer request for 50 units of Seclo has been approved by Green Life Pharmacy.",
    type: "Transfer",
    date: "2026-11-28",
    time: "04:20 PM",
    read: true,
    important: false,
  },
  {
    id: 5,
    title: "Purchase Recorded",
    message:
      "A purchase transaction of ৳4,500 has been recorded successfully.",
    type: "Purchase",
    date: "2026-11-28",
    time: "02:10 PM",
    read: true,
    important: false,
  },
  {
    id: 6,
    title: "Stock Dispatched",
    message:
      "Your transfer of 80 units of Napa Extend has been marked as dispatched.",
    type: "Transfer",
    date: "2026-11-27",
    time: "11:30 AM",
    read: true,
    important: false,
  },
  {
    id: 7,
    title: "Daily Sales Summary",
    message:
      "Today's recorded sales revenue is ৳8,450 from 36 transactions.",
    type: "Sales",
    date: "2026-11-27",
    time: "09:00 AM",
    read: true,
    important: false,
  },
  {
    id: 8,
    title: "Stock Received",
    message:
      "120 units of Ceevit 250mg have been marked as received from Popular Pharmacy.",
    type: "Transfer",
    date: "2026-11-26",
    time: "03:45 PM",
    read: true,
    important: false,
  },
  {
    id: 9,
    title: "System Update",
    message:
      "Your pharmacy inventory report is ready to review.",
    type: "System",
    date: "2026-11-25",
    time: "01:15 PM",
    read: true,
    important: false,
  },
];

const filterOptions = [
  "All",
  "Unread",
  "Stock",
  "Expiry",
  "Transfer",
  "Sales",
  "Purchase",
  "System",
];

function NotificationsPage() {
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);

  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedNotification, setSelectedNotification] =
    useState<NotificationItem | null>(null);

  const [detailOpen, setDetailOpen] = useState(false);

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  const importantCount = notifications.filter(
    (item) => item.important && !item.read
  ).length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      if (activeFilter === "All") return true;
      if (activeFilter === "Unread") return !item.read;
      return item.type === activeFilter;
    });
  }, [notifications, activeFilter]);

  const markAsRead = (id: number) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read: true } : item
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((item) => ({ ...item, read: true }))
    );
  };

  const removeNotification = (id: number) => {
    setNotifications((current) =>
      current.filter((item) => item.id !== id)
    );

    if (selectedNotification?.id === id) {
      setDetailOpen(false);
      setSelectedNotification(null);
    }
  };

  const openDetails = (item: NotificationItem) => {
    setSelectedNotification(item);
    setDetailOpen(true);
    markAsRead(item.id);
  };

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-GB");

  const groupedNotifications = useMemo(() => {
    const groups: Record<string, NotificationItem[]> = {};

    filteredNotifications.forEach((item) => {
      const label =
        item.date === "2026-11-29"
          ? "Today"
          : item.date === "2026-11-28"
            ? "Yesterday"
            : formatDate(item.date);

      if (!groups[label]) groups[label] = [];
      groups[label].push(item);
    });

    return Object.entries(groups);
  }, [filteredNotifications]);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Management</span>
            <span>/</span>
            <span className="text-emerald-600">Notifications</span>
          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Notification Center
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Stay updated with stock alerts, expiry warnings and pharmacy activities.
          </p>
        </div>

        <button
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CheckCheck size={17} />
          Mark All as Read
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Notifications"
          value={notifications.length.toString()}
          subtitle="All activity updates"
          icon={<Bell size={21} />}
          color="blue"
        />

        <SummaryCard
          title="Unread Notifications"
          value={unreadCount.toString()}
          subtitle="Require your attention"
          icon={<Clock3 size={21} />}
          color="amber"
        />

        <SummaryCard
          title="Important Alerts"
          value={importantCount.toString()}
          subtitle="Unread priority notifications"
          icon={<AlertTriangle size={21} />}
          color="rose"
        />
      </div>

      {/* Important alert banner */}
      {importantCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-white p-2 text-amber-600 shadow-sm">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="font-bold text-amber-900">
                Attention Required
              </h3>
              <p className="mt-1 text-sm text-amber-800">
                You have {importantCount} unread priority alerts. Review them to avoid stock and expiry issues.
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveFilter("Unread")}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            View Unread
          </button>
        </div>
      )}

      {/* Notification list */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">
                Recent Notifications
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Review and manage your pharmacy updates.
              </p>
            </div>

            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {filteredNotifications.length} notifications
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {filterOptions.map((option) => (
              <button
                key={option}
                onClick={() => setActiveFilter(option)}
                className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  activeFilter === option
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:text-emerald-700"
                }`}
              >
                {option}
                {option === "Unread" && unreadCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-white/20 px-1.5 py-0.5">
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {groupedNotifications.map(([group, items]) => (
            <div key={group}>
              <div className="bg-slate-50/70 px-5 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {group}
                </p>
              </div>

              {items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  onOpen={() => openDetails(item)}
                  onRead={() => markAsRead(item.id)}
                  onRemove={() => removeNotification(item.id)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          ))}

          {filteredNotifications.length === 0 && (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                <Bell size={28} />
              </div>
              <h3 className="mt-4 font-bold text-slate-800">
                No notifications found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                There are no notifications in this category.
              </p>
              <button
                onClick={() => setActiveFilter("All")}
                className="mt-4 text-sm font-semibold text-emerald-600 hover:underline"
              >
                View all notifications
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          {unreadCount} unread notifications remaining
        </div>
      </section>

      {/* Notification detail modal */}
      {detailOpen && selectedNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`rounded-xl p-3 ${typeColors[selectedNotification.type]}`}>
                  <NotificationIcon type={selectedNotification.type} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                    Notification Details
                  </p>
                  <h2 className="mt-1 font-bold text-slate-900">
                    {selectedNotification.title}
                  </h2>
                </div>
              </div>

              <button
                onClick={() => setDetailOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <p className="text-sm leading-relaxed text-slate-700">
                {selectedNotification.message}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between text-sm">
              <span className="text-slate-500">Category</span>
              <TypeBadge type={selectedNotification.type} />
            </div>

            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-slate-500">Date</span>
              <span className="font-medium text-slate-700">
                {formatDate(selectedNotification.date)}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-slate-500">Time</span>
              <span className="font-medium text-slate-700">
                {selectedNotification.time}
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-slate-500">Priority</span>
              <span className={`font-semibold ${selectedNotification.important ? "text-amber-600" : "text-slate-500"}`}>
                {selectedNotification.important ? "Important" : "Normal"}
              </span>
            </div>

            <button
              onClick={() => setDetailOpen(false)}
              className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationRow({
  item,
  onOpen,
  onRead,
  onRemove,
  formatDate,
}: {
  item: NotificationItem;
  onOpen: () => void;
  onRead: () => void;
  onRemove: () => void;
  formatDate: (date: string) => string;
}) {
  return (
    <div
      className={`group flex gap-3 px-5 py-4 transition hover:bg-slate-50 sm:gap-4 ${
        !item.read ? "bg-emerald-50/25" : "bg-white"
      }`}
    >
      <div className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeColors[item.type]}`}>
        <NotificationIcon type={item.type} />
      </div>

      <button
        onClick={onOpen}
        className="min-w-0 flex-1 text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`text-sm ${item.read ? "font-semibold text-slate-700" : "font-bold text-slate-900"}`}>
            {item.title}
          </h3>

          {!item.read && (
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          )}

          {item.important && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
              Important
            </span>
          )}
        </div>

        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">
          {item.message}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <TypeBadge type={item.type} />
          <span className="text-xs text-slate-400">
            {formatDate(item.date)} · {item.time}
          </span>
        </div>
      </button>

      <div className="flex shrink-0 flex-col items-center justify-center gap-1 sm:flex-row">
        {!item.read && (
          <button
            onClick={onRead}
            title="Mark as read"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-600"
          >
            <Check size={17} />
          </button>
        )}

        <button
          onClick={onRemove}
          title="Remove notification"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-rose-50 hover:text-rose-500"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

const typeColors: Record<NotificationType, string> = {
  Stock: "bg-amber-50 text-amber-600",
  Expiry: "bg-rose-50 text-rose-600",
  Transfer: "bg-blue-50 text-blue-600",
  Sales: "bg-emerald-50 text-emerald-600",
  Purchase: "bg-violet-50 text-violet-600",
  System: "bg-slate-100 text-slate-600",
};

function NotificationIcon({ type }: { type: NotificationType }) {
  const icons: Record<NotificationType, React.ReactNode> = {
    Stock: <Package size={19} />,
    Expiry: <AlertTriangle size={19} />,
    Transfer: <ArrowLeftRight size={19} />,
    Sales: <ShoppingCart size={19} />,
    Purchase: <ArrowDownToLine size={19} />,
    System: <Bell size={19} />,
  };

  return icons[type];
}

function TypeBadge({ type }: { type: NotificationType }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${typeColors[type]}`}>
      {type}
    </span>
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
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="mt-3 text-2xl font-bold text-slate-900">{value}</h3>
          <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${colors[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export default NotificationsPage;
