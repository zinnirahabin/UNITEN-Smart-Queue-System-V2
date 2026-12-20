import { API_URL } from "../lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Home,
  Info,
  Ticket,
  User,
} from "lucide-react";
import { useState } from "react";

const counterServices: Record<string, string> = {
  "1": "New Application Inquiries",
  "2": "Student Records Inquiries",
  "3": "ID Card & Security",
  "4": "Residency & Insurance",
  "5": "Financial & Scholarship",
};

type QueueData = {
  id: number;
  user_id: number;
  counter_id: number;
  queue_number: string;
  service_type: string;
  status: string;
};

export function QueueConfirmation({ counter }: { counter: string }) {
  const navigate = useNavigate();
  const service =
    counterServices[counter] ?? "Student Records Inquiries";

  const [queue, setQueue] = useState<QueueData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Create a queue for the authenticated student
  const confirmQueue = async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("authToken");

      if (!token) {
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      const response = await fetch(
        `${API_URL}/queues`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            counter_id: Number(counter),
            service_type: service,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Unable to create queue. Please try again."
        );
      }

      if (!result.data) {
        throw new Error(
          "Queue was not returned by the server."
        );
      }

      setQueue(result.data);

      localStorage.setItem(
        "currentStudentQueue",
        JSON.stringify(result.data)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  const cancelRequest = () => {
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="relative w-full max-w-md min-h-screen pb-24 bg-background">

        {/* Header */}
        <div className="px-5 pt-12 pb-4 flex items-center justify-between">
          <Link
            to="/request-queue"
            aria-label="Back"
            className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <h1 className="text-base font-bold text-foreground">
            Confirmation
          </h1>

          <button
            type="button"
            aria-label="Info"
            className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
          >
            <Info className="h-5 w-5" />
          </button>
        </div>

        {/* Confirmation heading */}
        <div className="mt-6 flex flex-col items-center px-5">
          <div className="h-20 w-20 rounded-full border-[3px] border-status-green flex items-center justify-center">
            <Check
              className="h-10 w-10 text-status-green"
              strokeWidth={3}
            />
          </div>

          <p className="mt-4 text-base font-bold text-foreground">
            {queue
              ? "Your Queue Has Been Requested!"
              : "Confirm Your Queue Request"}
          </p>
        </div>

        {/* Queue details */}
        <div className="px-5 mt-6">
          <div
            className="bg-card rounded-2xl overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="bg-muted text-center py-3 border-b border-border">
              <p className="text-sm font-extrabold tracking-wide text-foreground">
                QUEUE CONFIRMATION
              </p>
            </div>

            <dl className="p-5 space-y-3 text-sm">
              <Row
                label="Queue Number"
                value={queue?.queue_number ?? "Not requested yet"}
                emphasize
              />

              <Row
                label="Counter"
                value={`${counter} - ${service}`}
              />

              <Row
                label="Estimated Waiting Time"
                value="To be calculated"
              />

              <Row
                label="People Ahead"
                value="To be calculated"
              />

              {queue && (
                <Row label="Status" value={queue.status} />
              )}
            </dl>
          </div>
        </div>

        {/* Error message */}
        {error && (
          <p
            role="alert"
            className="px-5 mt-4 text-sm text-red-600"
          >
            {error}
          </p>
        )}

        {/* Action buttons */}
        <div className="px-5 mt-7 flex items-center gap-3">
          <button
            type="button"
            onClick={cancelRequest}
            disabled={loading || !!queue}
            className="px-6 py-3 rounded-xl border border-border bg-card text-foreground font-semibold text-sm transition hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={
              queue
                ? () => navigate({ to: "/queue-status" })
                : confirmQueue
            }
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg transition hover:bg-primary/90 disabled:opacity-50"
          >
            {loading
              ? "Requesting..."
              : queue
                ? "View Status"
                : "Request Queue"}

            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
          <NavItem icon={Home} label="Home" to="/" />

          <NavItem
            icon={Ticket}
            label="Queue"
            to="/queue-status"
            active
          />

          <NavItem icon={User} label="Profile" to="/profile" />
        </nav>

      </div>
    </div>
  );
}

function Row({
  label,
  value,
  emphasize,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="grid grid-cols-[130px_12px_1fr] items-baseline">
      <dt className="text-muted-foreground">{label}</dt>

      <span className="text-muted-foreground">:</span>

      <dd
        className={`text-foreground ${
          emphasize ? "text-lg font-extrabold" : "font-semibold"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

function NavItem({
  icon: Icon,
  label,
  to,
  active,
}: {
  icon: typeof Home;
  label: string;
  to: string;
  active?: boolean;
}) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-1 transition"
    >
      <Icon
        className={`h-6 w-6 ${
          active
            ? "text-primary fill-primary/20"
            : "text-muted-foreground"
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
