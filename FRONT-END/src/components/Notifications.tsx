import { API_URL } from "../lib/api";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Home, Info, Ticket, User } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type NotificationRecord = {
  id: string;
  type: string;
  data: {
    title?: string;
    message?: string;
    queue_id?: number | null;
  };
  read_at: string | null;
  created_at: string;
};

type NotificationApiResponse = {
  data: NotificationRecord[];
  unread_count: number;
  current_page: number;
  last_page: number;
};

export function Notifications() {
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("authToken");

  // Fetch notifications from Laravel
  const loadNotifications = useCallback(async () => {
    if (!token) {
      setError("Please log in to view your notifications.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/notifications`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load notifications.");
      }

      const result: NotificationApiResponse = await response.json();

      setItems(result.data ?? []);
      setUnreadCount(result.unread_count ?? 0);
      setError("");
    } catch (err) {
      console.error("Notification loading error:", err);
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadNotifications();

    // Refresh notifications every 5 seconds
    const interval = window.setInterval(() => {
      loadNotifications();
    }, 5000);

    return () => window.clearInterval(interval);
  }, [loadNotifications]);

  // Mark one notification as read
  const markAsRead = async (id: string) => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API_URL}/notifications/${id}/read`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read.");
      }

      await loadNotifications();
    } catch (err) {
      console.error("Mark notification as read error:", err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API_URL}/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark all notifications as read.");
      }

      await loadNotifications();
    } catch (err) {
      console.error("Mark all notifications as read error:", err);
    }
  };

  // Format notification date and time
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "Recently";
    }

    return date.toLocaleString("en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="relative w-full max-w-md min-h-screen pb-24 bg-background">

        {/* Header */}
        <div className="px-5 pt-12 pb-4">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              aria-label="Back"
              className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <h1 className="text-base font-semibold text-foreground">
              Notifications
            </h1>

            <button
              aria-label="Information"
              title="Notifications about your queue activity"
              className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
            >
              <Info className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2 border-b border-border" />
        </div>

        {/* Notification count and mark as read */}
        <div className="px-5 mt-2 mb-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {unreadCount} unread notification(s)
          </p>

          {items.length > 0 && unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-sm font-medium text-foreground hover:text-primary transition"
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Notification list */}
        <section className="px-5 space-y-3">

          {loading && (
            <p className="text-center text-sm text-muted-foreground py-8">
              Loading notifications...
            </p>
          )}

          {!loading && error && (
            <div className="rounded-xl bg-muted p-4 text-center">
              <p className="text-sm text-destructive">{error}</p>

              <button
                onClick={loadNotifications}
                className="mt-3 text-sm font-semibold text-primary"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && items.map((notification) => {
            const isUnread = !notification.read_at;

            return (
              <button
                key={notification.id}
                onClick={() => {
                  if (isUnread) {
                    markAsRead(notification.id);
                  }
                }}
                className={`w-full text-left rounded-xl border px-4 py-3 transition ${
                  isUnread
                    ? "bg-card border-primary/30"
                    : "bg-card border-border"
                }`}
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${
                      isUnread ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  />

                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm ${
                        isUnread
                          ? "text-foreground font-semibold"
                          : "text-muted-foreground"
                      }`}
                    >
                      {notification.data.title ?? "Queue Notification"}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {notification.data.message ?? "You have a new notification."}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatTime(notification.created_at)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}

          {!loading && !error && items.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              No notifications yet.
            </p>
          )}

        </section>

        {/* Bottom navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
          <NavItem to="/" icon={Home} label="Home" active />
          <NavItem to="/queue-status" icon={Ticket} label="Queue" />
          <NavItem to="/profile" icon={User} label="Profile" />
        </nav>

      </div>
    </div>
  );
}

function NavItem({
  to,
  icon: Icon,
  label,
  active,
}: {
  to: string;
  icon: typeof Home;
  label: string;
  active?: boolean;
}) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1 transition">
      <Icon
        className={`h-6 w-6 ${
          active ? "text-primary fill-primary/20" : "text-muted-foreground"
        }`}
      />

      <span
        className={`text-[11px] font-semibold ${
          active ? "text-primary" : "text-muted-foreground"
        }`}
      >
        {label}
      </span>
    </Link>
  );
}
