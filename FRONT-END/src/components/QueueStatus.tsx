import { API_URL } from "../lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Clock,
  Hash,
  Home,
  Info,
  MapPin,
  Ticket,
  User,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type CurrentQueue = {
  id: number;
  queueNumber: string;
  counterId: number;
  counter: string;
  service: string;
  peopleAhead: number;
  estimatedMinutes: number;
  stationLabel?: string | null;
  status: "Waiting" | "Serving" | "Completed";
};

type ServingQueue = {
  queueNumber: string;
  counterId: number;
  stationLabel?: string | null;
};

const API_URL = API_URL;

function getRecords(result: any): any[] {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.data)) return result.data.data;
  if (result?.data && typeof result.data === "object") {
    return [result.data];
  }
  return [];
}

export function QueueStatus() {
  const navigate = useNavigate();

  const [currentQueue, setCurrentQueue] =
    useState<CurrentQueue | null>(null);

  const [nowServing, setNowServing] =
    useState<ServingQueue | null>(null);

  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");

  const loadQueue = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    const authUser = JSON.parse(
      localStorage.getItem("authUser") || "null"
    );

    if (!token) {
      throw new Error("Please log in again to view your queue.");
    }

    if (authUser?.role && authUser.role !== "student") {
      throw new Error(
        "Please log in with your student account to view your queue."
      );
    }

    const headers = {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };

    // Get the logged-in student's queues
    const myResponse = await fetch(`${API_URL}/my-queue`, {
      method: "GET",
      headers,
    });

    const myResult = await myResponse.json();

    if (!myResponse.ok) {
      throw new Error(
        myResult.message || "Unable to load your queue."
      );
    }

    const myQueues = getRecords(myResult);

    // Select the most recent queue belonging to this student
    const latest = myQueues[0];

    if (latest) {
      const peopleAhead = Number(latest.people_ahead ?? 0);

      setCurrentQueue({
        id: Number(latest.id),
        queueNumber: latest.queue_number,
        counterId: Number(latest.counter_id),
        counter: `Counter ${latest.counter_id}`,
        service: latest.service_type,
        peopleAhead,
        estimatedMinutes: Number(
          latest.estimated_minutes ?? peopleAhead * 5
        ),
        stationLabel: latest.station_label ?? null,
        status:
          latest.status === "completed"
            ? "Completed"
            : latest.status === "serving"
              ? "Serving"
              : "Waiting",
      });
    } else {
      setCurrentQueue(null);
    }

    // Get public queue information for the Now Serving section
    const queueResponse = await fetch(`${API_URL}/queues`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    const queueResult = await queueResponse.json();

    if (!queueResponse.ok) {
      throw new Error(
        queueResult.message || "Unable to load current serving queue."
      );
    }

    const allQueues = getRecords(queueResult);

    const counterId = latest
      ? Number(latest.counter_id)
      : null;

    const serving = allQueues.find(
      (queue: any) =>
        queue.status === "serving" &&
        (counterId === null ||
          Number(queue.counter_id) === counterId)
    );

    setNowServing(
      serving
        ? {
            queueNumber: serving.queue_number,
            counterId: Number(serving.counter_id),
            stationLabel: serving.station_label ?? null,
          }
        : null
    );
  }, []);

  // Initial load and automatic refresh
  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        await loadQueue();
        if (active) setError("");
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to connect to the server."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    refresh();

    const interval = window.setInterval(refresh, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [loadQueue]);

  // Cancel queue in Laravel
  const cancelQueue = async () => {
    if (!currentQueue || cancelling) return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel ${currentQueue.queueNumber}?`
    );

    if (!confirmed) return;

    try {
      setCancelling(true);
      setCancelError("");

      const token = localStorage.getItem("authToken");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${API_URL}/queues/${currentQueue.id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to cancel your queue."
        );
      }

      localStorage.removeItem("currentStudentQueue");

      await loadQueue();
      navigate({ to: "/" });
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : "Unable to cancel queue. Please try again."
      );
    } finally {
      setCancelling(false);
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">
          Loading queue status...
        </p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="min-h-screen flex flex-col gap-4 items-center justify-center bg-background p-6">
        <p role="alert" className="text-sm text-red-600 text-center">
          {error}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-xl bg-primary px-5 py-3 text-primary-foreground"
        >
          Try Again
        </button>
      </div>
    );
  }

  // No current queue
  if (!currentQueue) {
    return (
      <div className="min-h-screen bg-background flex justify-center">
        <div className="relative w-full max-w-md min-h-screen pb-28 bg-background">
          <div className="px-5 pt-12 pb-4 flex items-center justify-between">
            <Link
              to="/"
              aria-label="Back"
              className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <h1 className="text-base font-bold text-foreground">
              My Queue Status
            </h1>

            <Info className="h-5 w-5 text-foreground" />
          </div>

          <section className="px-5 mt-6">
            <div
              className="bg-card rounded-3xl p-8 text-center"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <Ticket className="mx-auto h-10 w-10 text-muted-foreground" />

              <p className="mt-3 text-base font-bold text-foreground">
                I have no current queue number
              </p>

              <Link
                to="/request-queue"
                className="mt-5 inline-flex items-center justify-center px-5 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg transition hover:bg-primary/90"
              >
                Request Queue Number
              </Link>
            </div>
          </section>

          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
            <NavItem icon={Home} label="Home" to="/" />
            <NavItem icon={Ticket} label="Queue" to="/queue-status" active />
            <NavItem icon={User} label="Profile" to="/profile" />
          </nav>
        </div>
      </div>
    );
  }

  const statusStyle =
    currentQueue.status === "Completed"
      ? "bg-muted text-muted-foreground"
      : currentQueue.status === "Waiting"
        ? "bg-status-yellow text-status-yellow-foreground ring-2 ring-white/40 shadow-[0_0_24px_var(--status-yellow-glow)]"
        : "bg-status-green text-status-green-foreground ring-2 ring-white/40 shadow-[0_0_24px_var(--status-green-glow)]";

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="relative w-full max-w-md min-h-screen pb-28 bg-background">

        {/* Header */}
        <div className="px-5 pt-12 pb-4 flex items-center justify-between">
          <Link
            to="/"
            aria-label="Back"
            className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>

          <h1 className="text-base font-bold text-foreground">
            My Queue Status
          </h1>

          <Info className="h-5 w-5 text-foreground" />
        </div>

        {/* Queue Number */}
        <section className="px-5 mt-2">
          <div
            className="rounded-3xl p-6 text-center text-white"
            style={{
              backgroundImage: "var(--gradient-hero)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
              Your Queue Number
            </p>

            <p className="mt-2 text-7xl font-extrabold tracking-tight leading-none">
              {currentQueue.queueNumber}
            </p>

            <div className="mt-4 flex items-center justify-center gap-2 text-sm text-white/90">
              <MapPin className="h-4 w-4" />
              <span className="font-semibold">
                {currentQueue.stationLabel
                  ? `${currentQueue.counter} · ${currentQueue.stationLabel}`
                  : currentQueue.counter}
              </span>
              <span className="opacity-60">•</span>
              <span>{currentQueue.service}</span>
            </div>

            <div className="mt-5 flex justify-center">
              <span
                className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold ${statusStyle}`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                Status: {currentQueue.status}
              </span>
            </div>
          </div>
        </section>

        {/* Queue Position */}
        <section className="px-5 mt-5">
          <div
            className="bg-card rounded-2xl p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Stat
                icon={Users}
                label="People Ahead"
                value={`${currentQueue.peopleAhead}`}
              />

              <Stat
                icon={Clock}
                label="Estimated Time"
                value={`${currentQueue.estimatedMinutes} min`}
              />
            </div>

            <div className="mt-5 p-3 rounded-xl bg-muted">
              <p className="text-xs font-semibold text-foreground">
                Your Queue Position
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {currentQueue.status === "Completed"
                  ? "Your queue has been completed. Thank you!"
                  : currentQueue.status === "Serving"
                    ? "Your number is currently being served."
                    : currentQueue.peopleAhead === 0
                      ? "You’re next in line! It can be anytime now. Please stay nearby."
                      : `${currentQueue.peopleAhead} waiting queue(s) are ahead of you.`}
              </p>
            </div>
          </div>
        </section>

        {/* Real Now Serving from Laravel */}
        <section className="px-5 mt-5">
          <div
            className="bg-card rounded-2xl p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Hash className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">
                    Now Serving
                  </p>

                  <p className="text-lg font-extrabold text-foreground leading-tight">
                    {nowServing?.queueNumber ?? "—"}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs text-muted-foreground">
                  Counter
                </p>

                <p className="text-sm font-bold text-foreground">
                  {nowServing?.counterId ?? currentQueue.counterId}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Cancellation Error */}
        {cancelError && (
          <p
            role="alert"
            className="px-5 mt-4 text-sm text-red-600"
          >
            {cancelError}
          </p>
        )}

        {/* Cancel Queue */}
        <div className="px-5 mt-6">
          <button
            type="button"
            onClick={cancelQueue}
            disabled={
              cancelling || currentQueue.status !== "Waiting"
            }
            className="w-full px-6 py-3 rounded-xl border border-border bg-card text-foreground font-semibold text-sm transition hover:bg-muted disabled:opacity-50"
          >
            {cancelling ? "Cancelling..." : "Cancel Queue"}
          </button>

          {currentQueue.status !== "Waiting" && (
            <p className="mt-2 text-center text-xs text-muted-foreground">
              Only waiting queues can be cancelled.
            </p>
          )}
        </div>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
          <NavItem icon={Home} label="Home" to="/" />
          <NavItem icon={Ticket} label="Queue" to="/queue-status" active />
          <NavItem icon={User} label="Profile" to="/profile" />
        </nav>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-muted">
      <div className="h-10 w-10 rounded-lg bg-card flex items-center justify-center text-primary shrink-0">
        <Icon className="h-5 w-5" />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] text-muted-foreground leading-tight">
          {label}
        </p>

        <p className="text-lg font-extrabold text-foreground leading-tight">
          {value}
        </p>
      </div>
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
