import { API_URL } from "../lib/api";
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  RefreshCw,
  Search,
  Settings,
  Ticket,
  UserRound,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type StaffTab = "dashboard" | "queue" | "display";

type ApiQueue = {
  id: number;
  queue_number: string;
  counter_id: number;
  service_type: string;
  status: string;
  created_at?: string;
  called_at?: string | null;
  completed_at?: string | null;
  called_by_staff_id?: number | null;
};

type QueueItem = {
  id: number;
  queueNumber: string;
  counter: string;
  service: string;
  status: "Waiting" | "Serving" | "Done";
  time: string;
};

const API_URL = API_URL;

export function StaffDashboard() {
  const [activeTab, setActiveTab] = useState<StaffTab>("dashboard");
  const [queueSearch, setQueueSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [currentServing, setCurrentServing] = useState<QueueItem | null>(null);
  const [waitingQueues, setWaitingQueues] = useState<QueueItem[]>([]);
  const [completedQueues, setCompletedQueues] = useState<QueueItem[]>([]);
  const [staffStationLabel, setStaffStationLabel] = useState<string>("");
  const [isScheduledNow, setIsScheduledNow] = useState(false);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("authToken") || ""
      : "";

  const authUser =
    typeof window !== "undefined"
      ? JSON.parse(localStorage.getItem("authUser") || "{}")
      : {};

  const staffName =
    typeof window !== "undefined"
      ? localStorage.getItem("demoStaffName") || authUser.name || "Staff"
      : "Staff";

  const assignedCounter =
    typeof window !== "undefined"
      ? localStorage.getItem("demoStaffCounter") ||
        `Counter ${authUser.counter_id || 2}`
      : "Counter 2";

  const assignedStation = staffStationLabel || assignedCounter;

  const authHeaders = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const convertQueue = (
    queue: ApiQueue,
    status: "Waiting" | "Serving" | "Done"
  ): QueueItem => ({
    id: queue.id,
    queueNumber: queue.queue_number,
    counter: `Counter ${queue.counter_id}`,
    service: queue.service_type,
    status,
    time:
      status === "Serving"
        ? "Now"
        : status === "Done"
          ? "Done"
          : "Waiting",
  });

  const loadQueues = useCallback(async (showLoading = false) => {
    if (!token) {
      setError("Your login session was not found. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      if (showLoading) setLoading(true);

      const response = await fetch(`${API_URL}/staff/queues`, {
        method: "GET",
        headers: authHeaders,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to retrieve staff queues."
        );
      }

      // Laravel returns current_serving, waiting_queues
      // and completed_queues for the staff member's counter.
      const current = result.current_serving as ApiQueue | null;
      const waiting = (result.waiting_queues || []) as ApiQueue[];
      const completed = (result.completed_queues || []) as ApiQueue[];

      if (result.staff_label) setStaffStationLabel(`Counter ${result.staff_label}`);
      setIsScheduledNow(Boolean(result.is_scheduled_now));

      setCurrentServing(
        current ? convertQueue(current, "Serving") : null
      );

      setWaitingQueues(
        waiting.map((queue) => convertQueue(queue, "Waiting"))
      );

      setCompletedQueues(
        completed.map((queue) => convertQueue(queue, "Done"))
      );

      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the queue server."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadQueues(true);

    const interval = window.setInterval(() => {
      loadQueues(false);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [loadQueues]);

  const handleCallNext = async () => {
    if (actionLoading || waitingQueues.length === 0 || currentServing || !isScheduledNow) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/staff/queues/call-next`,
        {
          method: "POST",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to call the next queue.");
      }

      await loadQueues(false);

      setSuccess(
        result.message || "The next queue has been called successfully."
      );

      setActiveTab("dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to call the next queue."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteQueue = async (queueId: number) => {
    if (actionLoading) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/staff/queues/${queueId}/complete`,
        {
          method: "PATCH",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to complete this queue.");
      }

      await loadQueues(false);
      setSuccess(result.message || "Queue completed successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete this queue."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const nextQueues = waitingQueues.slice(0, 3);

  const queueRows: QueueItem[] = [
    ...(currentServing ? [currentServing] : []),
    ...waitingQueues,
    ...completedQueues.slice(0, 10),
  ];

  const filteredQueueRows = queueRows.filter((item) =>
    item.queueNumber
      .toLowerCase()
      .includes(queueSearch.trim().toLowerCase())
  );

  const pageTitle =
    activeTab === "display"
      ? "Display Screen"
      : activeTab === "queue"
        ? "Queue Management"
        : "Dashboard";

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("demoUserRole");
    localStorage.removeItem("demoStaffName");
    localStorage.removeItem("demoStaffCounter");
    window.location.href = "/login";
  };

  return (
    <main className="min-h-screen bg-[#F8F7F8]">
      <div className="flex min-h-screen">

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-border bg-white px-5 py-6 shadow-xl transition-transform duration-300 lg:static lg:translate-x-0 lg:shadow-none ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center gap-3 border-b border-border px-2 pb-7">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#B90024] text-white shadow-md">
              <span className="text-sm font-extrabold">U</span>
            </div>

            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-foreground">
                UNITEN
              </h1>
              <p className="text-[11px] font-semibold tracking-wider text-muted-foreground">
                SMART QUEUE
              </p>
            </div>
          </div>

          <div className="mt-8 px-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">
              Workspace
            </p>
          </div>

          <nav className="mt-3 space-y-2">
            <SidebarItem
              icon={LayoutDashboard}
              label="Dashboard"
              active={activeTab === "dashboard"}
              onClick={() => {
                setActiveTab("dashboard");
                setSidebarOpen(false);
              }}
            />

            <SidebarItem
              icon={Users}
              label="Queue Management"
              active={activeTab === "queue"}
              onClick={() => {
                setActiveTab("queue");
                setSidebarOpen(false);
              }}
            />

            <SidebarItem
              icon={Monitor}
              label="Display Screen"
              active={activeTab === "display"}
              onClick={() => {
                setActiveTab("display");
                setSidebarOpen(false);
              }}
            />
          </nav>

          <div className="mt-8 rounded-2xl bg-[#FFF1F3] p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#B90024]" />
              <p className="text-xs font-bold text-[#B90024]">
                Assigned Counter
              </p>
            </div>

            <p className="mt-2 text-lg font-extrabold text-foreground">
              {assignedStation}
            </p>

            <p className="mt-1 text-[11px] text-muted-foreground">
              Manage your counter queue here
            </p>
          </div>

          <div className="flex-1" />

          <div className="border-t border-border pt-5">
            <p className="mb-3 px-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted-foreground">
              Account
            </p>

            <div className="flex items-center gap-3 rounded-xl p-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCE7EB] text-[#B90024]">
                <UserRound className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">
                  {staffName}
                </p>
                <p className="text-xs text-muted-foreground">
                  Staff Account
                </p>
              </div>
            </div>

            <button
              type="button"
              className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#B90024] transition hover:bg-[#FFF1F3]"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        </aside>

        {/* Main content */}
        <section className="min-w-0 flex-1">

          <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-border bg-white/95 px-5 backdrop-blur-md md:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open menu"
                className="rounded-lg p-2 text-foreground hover:bg-muted lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <p className="text-lg font-extrabold tracking-tight text-foreground">
                  {pageTitle}
                </p>
                <p className="text-xs text-muted-foreground">
                  UNITEN Smart Queue System / {assignedStation}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="hidden gap-1.5 border-green-200 bg-green-50 px-3 py-1.5 text-green-700 sm:inline-flex"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                Queue system active
              </Badge>

              <button
                type="button"
                onClick={() => loadQueues(true)}
                aria-label="Refresh queues"
                disabled={loading}
                className="rounded-xl border border-border p-2.5 text-muted-foreground transition hover:bg-muted disabled:opacity-50"
              >
                <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} />
              </button>

              <button
                type="button"
                aria-label="Notifications"
                className="relative rounded-xl border border-border p-2.5 text-muted-foreground transition hover:bg-muted"
              >
                <Bell className="h-5 w-5" />
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] space-y-7 px-5 py-7 md:px-8 md:py-9">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Welcome back,
                </p>

                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                  Hello, {staffName}!
                </h2>

                <p className="mt-2 text-sm text-muted-foreground">
                  Here's what's happening at {assignedStation} today.
                </p>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-3 shadow-sm">
                <Clock className="h-4 w-4 text-[#B90024]" />
                <span className="text-xs font-bold text-foreground">
                  Staff Queue Console
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            {success && (
              <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
                {success}
              </div>
            )}

            {loading ? (
              <div className="rounded-2xl border border-border bg-white p-12 text-center shadow-sm">
                <RefreshCw className="mx-auto h-7 w-7 animate-spin text-[#B90024]" />
                <p className="mt-3 text-sm font-semibold text-muted-foreground">
                  Loading queue information...
                </p>
              </div>
            ) : activeTab === "display" ? (
              <DisplayScreen
                currentNumber={currentServing?.queueNumber ?? "—"}
                counter={assignedStation}
                nextQueues={nextQueues.map((queue) => queue.queueNumber)}
              />
            ) : activeTab === "dashboard" ? (
              <>
                {/* Current serving */}
                <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
                  <div className="grid lg:grid-cols-[1.5fr_1fr]">
                    <div className="relative overflow-hidden bg-gradient-to-br from-[#FF7777] via-[#E51B3E] to-[#A90025] p-7 text-white md:p-9">
                      <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full border-[30px] border-white/10" />
                      <div className="absolute -bottom-16 right-24 h-40 w-40 rounded-full bg-white/5" />

                      <div className="relative">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                          <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/80">
                            Current Queue
                          </p>
                        </div>

                        <p className="mt-7 text-sm font-medium text-white/80">
                          Now Serving
                        </p>

                        <h2 className="mt-1 text-6xl font-extrabold tracking-tight md:text-7xl">
                          {currentServing?.queueNumber ?? "—"}
                        </h2>

                        <p className="mt-3 text-sm font-semibold text-white/90">
                          {assignedStation}
                        </p>

                        <button
                          type="button"
                          onClick={handleCallNext}
                          disabled={waitingQueues.length === 0 || actionLoading || Boolean(currentServing) || !isScheduledNow}
                          className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-[#B90024] shadow-lg transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionLoading ? "Processing..." : currentServing ? "Complete Current Queue First" : "Call Next Queue"}
                          <ArrowRight className="h-4 w-4" />
                        </button>

                        {currentServing ? (
                          <button
                            type="button"
                            onClick={() => handleCompleteQueue(currentServing.id)}
                            disabled={actionLoading}
                            className="mt-3 inline-flex items-center justify-center rounded-xl border border-white/70 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-white/10 disabled:opacity-50"
                          >
                            Complete {currentServing.queueNumber}
                          </button>
                        ) : (
                          <p className="mt-3 text-[11px] text-white/75">
                            Complete your current student before calling the next queue.
                          </p>
                        )}
                        {!isScheduledNow && (
                          <p className="mt-2 text-[11px] font-semibold text-white">
                            You are currently outside your scheduled working hours.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col justify-center gap-5 p-7 md:p-8">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Next in line
                        </p>

                        <p className="mt-2 text-3xl font-extrabold text-foreground">
                          {nextQueues[0]?.queueNumber ?? "—"}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {waitingQueues.length} queue(s) waiting
                        </p>
                      </div>

                      <div className="h-px bg-border" />

                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          Upcoming queues
                        </p>

                        {nextQueues.length > 0 ? (
                          nextQueues.map((queue, index) => (
                            <div
                              key={queue.id}
                              className="flex items-center justify-between rounded-xl bg-[#F8F7F8] px-4 py-3"
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-muted-foreground">
                                  {index + 1}
                                </span>

                                <span className="text-sm font-bold text-foreground">
                                  {queue.queueNumber}
                                </span>
                              </div>

                              <span className="text-[10px] font-bold uppercase text-muted-foreground">
                                Waiting
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="rounded-xl bg-muted p-4 text-xs font-medium text-muted-foreground">
                            No upcoming queues.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Statistics */}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <StatCard
                    icon={Clock}
                    label="Waiting Queues"
                    value={waitingQueues.length}
                    description="Students waiting for service"
                    accent="red"
                  />

                  <StatCard
                    icon={CheckCircle2}
                    label="Completed Today"
                    value={completedQueues.length}
                    description="Queues successfully completed"
                    accent="green"
                  />

                  <StatCard
                    icon={Ticket}
                    label="Next Queue"
                    value={nextQueues[0]?.queueNumber ?? "—"}
                    description="Next student to be called"
                    accent="blue"
                  />
                </div>

                {/* Queue overview */}
                <div className="rounded-2xl border border-border bg-white p-5 shadow-sm md:p-6">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="text-base font-extrabold text-foreground">
                        Queue Overview
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        A quick look at your counter's queue activity.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("queue")}
                      className="inline-flex items-center gap-2 text-xs font-bold text-[#B90024] hover:underline"
                    >
                      View all queues
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {nextQueues.map((queue, index) => (
                      <div
                        key={queue.id}
                        className="rounded-xl border border-border bg-[#FCFAFB] p-4"
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Position {index + 1}
                        </p>

                        <p className="mt-2 text-xl font-extrabold text-foreground">
                          {queue.queueNumber}
                        </p>

                        <Badge
                          variant="outline"
                          className="mt-3 border-yellow-200 bg-yellow-50 text-yellow-700"
                        >
                          Waiting
                        </Badge>
                      </div>
                    ))}

                    {nextQueues.length === 0 && (
                      <div className="rounded-xl bg-muted p-5 text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
                        There are currently no waiting queues at this counter.
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* Queue management */
              <div className="rounded-2xl border border-border bg-white p-5 shadow-sm md:p-7">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <h3 className="text-lg font-extrabold text-foreground">
                      Queue Management
                    </h3>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Monitor waiting, serving and completed queues.
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative sm:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                      <Input
                        value={queueSearch}
                        onChange={(event) => setQueueSearch(event.target.value)}
                        placeholder="Search queue number..."
                        className="h-11 rounded-xl bg-[#FCFAFB] pl-9 text-sm"
                      />
                    </div>

                    <Badge
                      variant="outline"
                      className="w-fit border-yellow-200 bg-yellow-50 px-3 py-2 text-yellow-700"
                    >
                      {waitingQueues.length} waiting
                    </Badge>
                  </div>
                </div>

                <div className="mt-6 overflow-x-auto rounded-xl border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-[#F8F7F8] hover:bg-[#F8F7F8]">
                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Queue Number
                        </TableHead>

                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Service Type
                        </TableHead>

                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Status
                        </TableHead>

                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Priority
                        </TableHead>

                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Time
                        </TableHead>

                        <TableHead className="px-5 py-4 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {filteredQueueRows.map((item) => (
                        <TableRow
                          key={item.id}
                          className="transition hover:bg-[#FCFAFB]"
                        >
                          <TableCell className="px-5 py-4 font-extrabold text-foreground">
                            {item.queueNumber}
                          </TableCell>

                          <TableCell className="px-5 py-4 text-sm text-muted-foreground">
                            {item.service}
                          </TableCell>

                          <TableCell className="px-5 py-4">
                            <StatusBadge status={item.status} />
                          </TableCell>

                          <TableCell className="px-5 py-4">
                            <span className="text-xs text-muted-foreground">
                              Not assigned
                            </span>
                          </TableCell>

                          <TableCell className="px-5 py-4 text-sm text-muted-foreground">
                            {item.time}
                          </TableCell>

                          <TableCell className="px-5 py-4">
                            {item.status === "Serving" ? (
                              <button
                                type="button"
                                onClick={() => handleCompleteQueue(item.id)}
                                disabled={actionLoading}
                                className="rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition hover:bg-green-100 disabled:opacity-50"
                              >
                                Complete
                              </button>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}

                      {filteredQueueRows.length === 0 && (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="px-5 py-12 text-center"
                          >
                            <Ticket className="mx-auto h-8 w-8 text-muted-foreground/50" />

                            <p className="mt-3 text-sm font-bold text-foreground">
                              No queue found
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              Try another queue number or check back later.
                            </p>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <p className="text-xs text-muted-foreground">
                    Showing {filteredQueueRows.length} queue record(s)
                  </p>

                  <button
                    type="button"
                    onClick={() => setActiveTab("display")}
                    className="inline-flex items-center gap-2 text-xs font-bold text-[#B90024] hover:underline"
                  >
                    Open Display Screen
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

// Statistic card
function StatCard({
  icon: Icon,
  label,
  value,
  description,
  accent,
}: {
  icon: typeof Clock;
  label: string;
  value: number | string;
  description: string;
  accent: "red" | "green" | "blue";
}) {
  const accentStyles = {
    red: "bg-[#FFF1F3] text-[#B90024]",
    green: "bg-green-50 text-green-700",
    blue: "bg-sky-50 text-sky-700",
  };

  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-muted-foreground">
            {label}
          </p>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-foreground">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${accentStyles[accent]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

// Display Screen
function DisplayScreen({
  currentNumber,
  counter,
  nextQueues,
}: {
  currentNumber: string;
  counter: string;
  nextQueues: string[];
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
      <div className="border-b border-border px-6 py-5">
        <p className="text-lg font-extrabold text-foreground">
          Public Queue Display
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          Live queue information for {counter}
        </p>
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-[1.5fr_1fr] lg:p-7">
        <div className="flex min-h-[400px] flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF7777] via-[#E51B3E] to-[#A90025] p-8 text-center text-white">
          <div className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
            <p className="text-xs font-bold uppercase tracking-[0.2em]">
              Now Serving
            </p>
          </div>

          <p className="mt-9 text-7xl font-extrabold tracking-tight md:text-9xl">
            {currentNumber}
          </p>

          <p className="mt-7 text-2xl font-extrabold">
            {counter}
          </p>

          <p className="mt-2 text-xs text-white/80">
            Please proceed to the assigned counter.
          </p>
        </div>

        <div className="rounded-3xl bg-[#F8F7F8] p-5 md:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-foreground">
                Upcoming Queues
              </h3>

              <p className="mt-1 text-xs text-muted-foreground">
                Please wait for your number to be called.
              </p>
            </div>

            <Users className="h-5 w-5 text-[#B90024]" />
          </div>

          <div className="mt-6 space-y-3">
            {nextQueues.length > 0 ? (
              nextQueues.map((queueNumber, index) => (
                <div
                  key={queueNumber}
                  className="flex items-center gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F3] text-sm font-extrabold text-[#B90024]">
                    {index + 1}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Next {index + 1}
                    </p>

                    <p className="mt-1 truncate text-xl font-extrabold text-foreground">
                      {queueNumber}
                    </p>
                  </div>

                  <Badge
                    variant="outline"
                    className="border-yellow-200 bg-yellow-50 text-yellow-700"
                  >
                    Waiting
                  </Badge>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center">
                <Ticket className="mx-auto h-8 w-8 text-muted-foreground/50" />

                <p className="mt-3 text-sm font-bold text-foreground">
                  No upcoming queues
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Waiting queues will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Queue status badge
function StatusBadge({
  status,
}: {
  status: "Waiting" | "Serving" | "Done";
}) {
  const styles = {
    Serving: "border-transparent bg-[#FFF1F3] text-[#B90024]",
    Waiting: "border-transparent bg-yellow-50 text-yellow-700",
    Done: "border-transparent bg-green-50 text-green-700",
  };

  return (
    <Badge variant="outline" className={styles[status]}>
      {status}
    </Badge>
  );
}

// Sidebar navigation item
function SidebarItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
        active
          ? "bg-[#FFF1F3] text-[#B90024] shadow-sm"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>

      {active && (
        <span className="ml-auto h-2 w-2 rounded-full bg-[#B90024]" />
      )}
    </button>
  );
}
