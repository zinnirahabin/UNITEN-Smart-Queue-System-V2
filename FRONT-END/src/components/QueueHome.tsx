import { API_URL } from "../lib/api";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Clock,
  Home,
  Ticket,
  User,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

type QueueStatus = "Waiting" | "Serving" | "Completed";

type CurrentQueue = {
  id: number;
  queueNumber: string;
  counter: string;
  counterId: number;
  service: string;
  peopleAhead: number;
  estimatedMinutes: number;
  status: QueueStatus;
  stationLabel?: string | null;
};

type QueueApiRecord = {
  id: number;
  user_id: number;
  counter_id: number;
  queue_number: string;
  service_type: string;
  status: string;
  people_ahead?: number;
  estimated_minutes?: number;
  station_label?: string | null;
};

type QueueApiResponse = {
  data?: QueueApiRecord[];
};

type AuthUser = {
  id: number;
  name: string;
  student_id: string;
  email: string;
};

type CounterServing = {
  counterId: number;
  queueNumber: string | null;
};

// API_URL is imported from ../lib/api
const COUNTER_IDS = [1, 2, 3, 4, 5];

export function QueueHome() {
  const [currentQueue, setCurrentQueue] = useState<CurrentQueue | null>(null);
  const [studentName, setStudentName] = useState("Student");
  const [counterServing, setCounterServing] = useState<CounterServing[]>(
    COUNTER_IDS.map((counterId) => ({ counterId, queueNumber: null }))
  );
  const [upcoming, setUpcoming] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  // Get logged-in student information.
  useEffect(() => {
    const savedUser = localStorage.getItem("authUser");

    if (savedUser) {
      try {
        const user: AuthUser = JSON.parse(savedUser);
        setStudentName(user.name || "Student");
      } catch (error) {
        console.error("Unable to read student information:", error);
      }
    }
  }, []);

  // Load the student's queue and the current serving queue at all five counters.
  // Refresh every five seconds so the dashboard stays up to date.
  useEffect(() => {
    let cancelled = false;

    async function loadQueue(showInitialLoading = false) {
      if (showInitialLoading) setLoading(true);
      setFetchError(false);

      const token = localStorage.getItem("authToken");

      if (!token) {
        if (!cancelled) {
          setFetchError(true);
          setLoading(false);
        }
        return;
      }

      try {
        // Fetch the student's own queue. This remains separate from the
        // public overview of all five counters.
        const myQueueResponse = await fetch(`${API_URL}/my-queue`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const myQueueResult: QueueApiResponse = await myQueueResponse.json();

        if (!myQueueResponse.ok) {
          throw new Error("Failed to fetch student queues.");
        }

        if (cancelled) return;

        const studentQueue = myQueueResult.data?.[0] ?? null;

        if (studentQueue) {
          const statusMap: Record<string, QueueStatus> = {
            waiting: "Waiting",
            serving: "Serving",
            completed: "Completed",
          };

          const mappedStatus = statusMap[studentQueue.status.toLowerCase()];

          if (!mappedStatus) {
            throw new Error(`Unknown queue status: ${studentQueue.status}`);
          }

          setCurrentQueue({
            id: studentQueue.id,
            queueNumber: studentQueue.queue_number,
            counter: `Counter ${studentQueue.counter_id}`,
            counterId: studentQueue.counter_id,
            service: studentQueue.service_type,
            peopleAhead: studentQueue.people_ahead ?? 0,
            estimatedMinutes: studentQueue.estimated_minutes ?? 0,
            status: mappedStatus,
            stationLabel: studentQueue.station_label ?? null,
          });
        } else {
          setCurrentQueue(null);
        }

        // No counter_id filter: QueueController@index returns today's queues
        // across every counter when this query parameter is omitted.
        const publicResponse = await fetch(`${API_URL}/queues`, {
          method: "GET",
          headers: { Accept: "application/json" },
        });

        const publicResult: QueueApiResponse = await publicResponse.json();

        if (!publicResponse.ok) {
          throw new Error("Unable to load public queue information.");
        }

        if (cancelled) return;

        const allQueues = publicResult.data ?? [];

        // Always render counters 1–5, even when no queue is being served.
        const servingByCounter = COUNTER_IDS.map((counterId) => {
          const servingQueue = allQueues
            .filter(
              (queue) =>
                Number(queue.counter_id) === counterId &&
                queue.status.toLowerCase() === "serving"
            )
            .sort((a, b) => a.id - b.id)[0];

          return {
            counterId,
            queueNumber: servingQueue?.queue_number ?? null,
          };
        });

        setCounterServing(servingByCounter);

        // Upcoming queues remain specific to the student's own counter.
        if (studentQueue) {
          const counterQueues = allQueues
            .filter(
              (queue) =>
                Number(queue.counter_id) === Number(studentQueue.counter_id)
            )
            .sort((a, b) => a.id - b.id);

          setUpcoming(
            counterQueues
              .filter((queue) => queue.status.toLowerCase() === "waiting")
              .slice(0, 8)
              .map((queue) => queue.queue_number)
          );
        } else {
          setUpcoming([]);
        }
      } catch (error) {
        console.error("Error loading queue information:", error);

        if (!cancelled) {
          setFetchError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadQueue(true);
    const intervalId = window.setInterval(() => loadQueue(false), 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div className="relative w-full max-w-md min-h-screen pb-24 bg-background">
        {/* HERO HEADER */}
        <div
          className="relative px-5 pt-12 pb-10 rounded-b-[2.5rem]"
          style={{ backgroundImage: "var(--gradient-hero)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm/none text-white/80 font-medium">
                Welcome back
              </p>
              <h1 className="mt-1 text-2xl font-bold text-white tracking-tight">
                Hi, {studentName}!
              </h1>
            </div>

            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative h-11 w-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition hover:bg-white/25"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-status-green" />
            </Link>
          </div>

          {/* REQUEST QUEUE */}
          <Link
            to="/request-queue"
            className="mt-7 w-full bg-card rounded-2xl p-4 flex items-center gap-3 text-left transition hover:scale-[1.01] active:scale-[0.99]"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground">
                Request Queue Number
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Skip the line and monitor your queue in real-time
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
          </Link>
        </div>

        {/* NOW SERVING - ALL FIVE COUNTERS */}
        <section className="px-5 mt-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-foreground">
              Now Serving
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <span className="h-2 w-2 rounded-full bg-status-green" />
              Live updates
            </span>
          </div>

          <div
            className="bg-card rounded-3xl p-4"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            {fetchError ? (
              <div className="rounded-2xl bg-muted p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Unable to load counter information. Please check your connection.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {counterServing.map((counter) => (
                  <div
                    key={counter.counterId}
                    className="rounded-2xl border border-border bg-card p-3"
                  >
                    <p className="text-xs font-semibold text-muted-foreground">
                      Counter {counter.counterId}
                    </p>
                    <div
                      className="mt-2 rounded-xl py-3 text-center"
                      style={{ backgroundImage: "var(--gradient-card-blue)" }}
                    >
                      <p className="text-lg font-extrabold tracking-tight text-queue-blue-foreground">
                        {loading ? "..." : counter.queueNumber ?? "—"}
                      </p>
                    </div>
                    <div className="mt-2 flex justify-center">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          counter.queueNumber
                            ? "bg-status-green text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {loading
                          ? "Loading"
                          : counter.queueNumber
                          ? "Serving"
                          : "Idle"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upcoming queues for the student's own counter */}
            <div className="mt-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Upcoming Queue List
                </p>
                {currentQueue && (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {currentQueue.counter}
                  </span>
                )}
              </div>

              {upcoming.length > 0 ? (
                <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
                  {upcoming.map((number, index) => (
                    <div
                      key={number}
                      className="shrink-0 px-5 py-2 rounded-full text-sm font-semibold text-queue-blue-foreground"
                      style={{
                        backgroundImage: "var(--gradient-card-blue)",
                        opacity: 1 - index * 0.08,
                      }}
                    >
                      {number}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl bg-muted p-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    {currentQueue
                      ? "No upcoming queues at your counter."
                      : "Request a queue number to view upcoming queues."}
                  </p>
                </div>
              )}

              {upcoming.length > 0 && (
                <div className="flex justify-center gap-1.5 mt-4">
                  {[0, 1, 2, 3].map((index) => (
                    <span
                      key={index}
                      className={`h-1.5 rounded-full transition-all ${
                        index === 1 ? "w-5 bg-primary" : "w-1.5 bg-border"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* STUDENT'S CURRENT QUEUE */}
        <section className="px-5 mt-6">
          <h2 className="text-base font-bold text-foreground mb-3">
            Your Current Queue Number
          </h2>

          <div
            className="bg-card rounded-3xl p-5"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            {loading ? (
              <div className="rounded-2xl bg-muted py-8 px-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Loading queue information...
                </p>
              </div>
            ) : fetchError ? (
              <div className="rounded-2xl bg-muted py-8 px-4 text-center">
                <Ticket className="mx-auto h-9 w-9 text-muted-foreground" />
                <p className="mt-3 text-base font-bold text-foreground">
                  Unable to load queue
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Please check your login and backend connection.
                </p>
              </div>
            ) : currentQueue ? (
              <>
                <div
                  className="rounded-2xl py-5 text-center"
                  style={{ backgroundImage: "var(--gradient-card-blue)" }}
                >
                  <p className="text-4xl font-extrabold tracking-tight text-queue-blue-foreground">
                    {currentQueue.queueNumber}
                  </p>
                  <p className="text-xs font-medium text-queue-blue-foreground/80 mt-1">
                    {currentQueue.status === "Serving" && currentQueue.stationLabel
                      ? `Counter ${currentQueue.stationLabel} • ${currentQueue.service}`
                      : `${currentQueue.counter} • ${currentQueue.service}`}
                  </p>
                </div>

                <div className="mt-4 flex justify-center">
                  <span
                    className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold ${
                      currentQueue.status === "Waiting"
                        ? "bg-status-yellow text-status-yellow-foreground"
                        : currentQueue.status === "Serving"
                        ? "bg-status-green text-white"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        currentQueue.status === "Waiting"
                          ? "bg-status-yellow-foreground animate-pulse"
                          : currentQueue.status === "Serving"
                          ? "bg-white"
                          : "bg-muted-foreground"
                      }`}
                    />
                    Status: {currentQueue.status}
                  </span>
                </div>

                {currentQueue.status === "Serving" && currentQueue.stationLabel && (
                  <div className="mt-4 rounded-2xl border-2 border-green-500 bg-green-50 p-4 text-center text-green-900">
                    <p className="text-xs font-bold uppercase tracking-wider">
                      Your turn — please proceed
                    </p>
                    <p className="mt-1 text-2xl font-extrabold">
                      Counter {currentQueue.stationLabel}
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      PLEASE PROCEED TO COUNTER {currentQueue.stationLabel}
                    </p>
                  </div>
                )}

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-muted">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        People Ahead
                      </p>
                      <p className="text-base font-bold text-foreground leading-tight">
                        {currentQueue.peopleAhead}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-muted">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        Est. Time
                      </p>
                      <p className="text-base font-bold text-foreground leading-tight">
                        {currentQueue.estimatedMinutes} min
                      </p>
                    </div>
                  </div>
                </div>

                {currentQueue.status === "Completed" && (
                  <div className="mt-4 rounded-xl bg-muted p-3 text-center">
                    <p className="text-sm font-medium text-muted-foreground">
                      Your queue has been completed. Thank you!
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl bg-muted py-8 px-4 text-center">
                <Ticket className="mx-auto h-9 w-9 text-muted-foreground" />
                <p className="mt-3 text-base font-bold text-foreground">
                  I have no current queue number
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Request a queue number to get started.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* BOTTOM NAVIGATION */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
          <NavItem icon={Home} label="Home" to="/" active />
          <NavItem icon={Ticket} label="Queue" to="/queue-status" />
          <NavItem icon={User} label="Profile" to="/profile" />
        </nav>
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
