import { API_URL } from "../lib/api";
import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  LogOut,
  Monitor,
  Pencil,
  ShieldCheck,
  Timer,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const API_URL = API_URL;
const MAX_STAFF_PER_COUNTER = 3;
const stationCodes = ["A", "B", "C"];

type AdminTab = "dashboard" | "users" | "scheduling" | "monitoring";

type DashboardStats = {
  date: string;
  total_queues: number;
  completed_queues: number;
  waiting_queues: number;
  serving_queues: number;
  cancelled_queues: number;
  active_counters: number;
  total_counters: number;
  total_staff: number;
};

type StaffMember = {
  id: number;
  name: string;
  email: string;
  role: string;
  counter_id: number;
  counter: string;
  staff_label: string;
  station_code: string;
};

type StaffForm = {
  name: string;
  email: string;
  password: string;
  counter_id: string;
  station_code: string;
};

const emptyForm: StaffForm = {
  name: "",
  email: "",
  password: "",
  counter_id: "1",
  station_code: "A",
};

const counterOptions = [
  { id: 1, name: "Counter 1" },
  { id: 2, name: "Counter 2" },
  { id: 3, name: "Counter 3" },
  { id: 4, name: "Counter 4" },
  { id: 5, name: "Counter 5" },
];

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");

  // Dashboard states
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  // Staff management states
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [staffError, setStaffError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Staff form states
  const [form, setForm] = useState<StaffForm>({ ...emptyForm });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savingStaff, setSavingStaff] = useState(false);

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      throw new Error("Admin session expired. Please log in again.");
    }

    return {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("demoUserRole");
    localStorage.removeItem("demoStaffName");
    localStorage.removeItem("demoStaffCounter");
  };

  // ==========================================
  // FETCH DASHBOARD STATISTICS
  // ==========================================

  useEffect(() => {
    let mounted = true;

    const fetchDashboardStats = async () => {
      try {
        const response = await fetch(`${API_URL}/admin/dashboard`, {
          headers: getAuthHeaders(),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load dashboard statistics."
          );
        }

        if (mounted) {
          setStats(data);
          setStatsError("");
        }
      } catch (error) {
        if (mounted) {
          setStatsError(
            error instanceof Error
              ? error.message
              : "Unable to connect to the backend."
          );
        }
      } finally {
        if (mounted) {
          setLoadingStats(false);
        }
      }
    };

    fetchDashboardStats();

    const interval = setInterval(fetchDashboardStats, 10000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // ==========================================
  // FETCH STAFF FROM MYSQL
  // ==========================================

  const fetchStaff = async () => {
    setLoadingStaff(true);
    setStaffError("");

    try {
      const response = await fetch(`${API_URL}/admin/staff`, {
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load staff accounts.");
      }

      setStaff(data.data || []);
    } catch (error) {
      setStaffError(
        error instanceof Error
          ? error.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoadingStaff(false);
    }
  };

  useEffect(() => {
    if (activeTab === "users" || activeTab === "scheduling") {
      fetchStaff();
    }
  }, [activeTab]);

  // ==========================================
  // CALCULATE STAFF CAPACITY PER COUNTER
  // ==========================================

  const getStaffCount = (counterId: number) => {
    return staff.filter(
      (member) => member.counter_id === counterId
    ).length;
  };

  const getAvailableSlots = (counterId: number) => {
    return Math.max(
      0,
      MAX_STAFF_PER_COUNTER - getStaffCount(counterId)
    );
  };

  const getStationOptions = (counterId: number) => {
    return stationCodes.map((code) => ({
      code,
      occupied: staff.some(
        (member) =>
          member.counter_id === counterId &&
          member.station_code === code &&
          member.id !== editingId
      ),
    }));
  };

  const handleCounterChange = (counterId: string) => {
    const available = stationCodes.find((code) =>
      !staff.some(
        (member) =>
          member.counter_id === Number(counterId) &&
          member.station_code === code &&
          member.id !== editingId
      )
    );

    setForm((previous) => ({
      ...previous,
      counter_id: counterId,
      station_code: available || "A",
    }));
  };

  // ==========================================
  // FORM HANDLING
  // ==========================================

  const resetForm = () => {
    setForm({ ...emptyForm });
    setEditingId(null);
  };

  const updateForm = (field: keyof StaffForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // ==========================================
  // ADD STAFF
  // ==========================================

  const addStaff = async (event: React.FormEvent) => {
    event.preventDefault();

    setSavingStaff(true);
    setStaffError("");
    setSuccessMessage("");

    try {
      const response = await fetch(`${API_URL}/admin/staff`, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          counter_id: Number(form.counter_id),
          station_code: form.station_code,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create staff account.");
      }

      setSuccessMessage("Staff account created successfully!");
      resetForm();

      await fetchStaff();

      // Refresh dashboard staff count
      const statsResponse = await fetch(`${API_URL}/admin/dashboard`, {
        headers: getAuthHeaders(),
      });

      if (statsResponse.ok) {
        setStats(await statsResponse.json());
      }
    } catch (error) {
      setStaffError(
        error instanceof Error
          ? error.message
          : "Unable to create staff account."
      );
    } finally {
      setSavingStaff(false);
    }
  };

  // ==========================================
  // START EDITING STAFF
  // ==========================================

  const startEdit = (user: StaffMember) => {
    setEditingId(user.id);

    setForm({
      name: user.name,
      email: user.email,
      password: "",
      counter_id: String(user.counter_id),
      station_code: user.station_code,
    });

    setStaffError("");
    setSuccessMessage("");
  };

  // ==========================================
  // UPDATE STAFF
  // ==========================================

  const updateStaff = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!editingId) return;

    setSavingStaff(true);
    setStaffError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_URL}/admin/staff/${editingId}`,
        {
          method: "PUT",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            counter_id: Number(form.counter_id),
            station_code: form.station_code,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update staff account.");
      }

      setSuccessMessage("Staff account updated successfully!");
      resetForm();

      await fetchStaff();

      const statsResponse = await fetch(`${API_URL}/admin/dashboard`, {
        headers: getAuthHeaders(),
      });

      if (statsResponse.ok) {
        setStats(await statsResponse.json());
      }
    } catch (error) {
      setStaffError(
        error instanceof Error
          ? error.message
          : "Unable to update staff account."
      );
    } finally {
      setSavingStaff(false);
    }
  };

  // ==========================================
  // DELETE STAFF
  // ==========================================

  const deleteStaff = async (user: StaffMember) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${user.name}?`
    );

    if (!confirmed) return;

    setStaffError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_URL}/admin/staff/${user.id}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete staff account.");
      }

      setSuccessMessage("Staff account deleted successfully!");

      if (editingId === user.id) {
        resetForm();
      }

      await fetchStaff();

      const statsResponse = await fetch(`${API_URL}/admin/dashboard`, {
        headers: getAuthHeaders(),
      });

      if (statsResponse.ok) {
        setStats(await statsResponse.json());
      }
    } catch (error) {
      setStaffError(
        error instanceof Error
          ? error.message
          : "Unable to delete staff account."
      );
    }
  };

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <main className="min-h-screen bg-secondary p-4 lg:p-8">
      <div className="mx-auto grid max-w-7xl gap-5 lg:grid-cols-[280px_1fr]">

        {/* SIDEBAR */}
        <aside className="rounded-xl bg-card p-5 shadow-sm lg:min-h-[calc(100vh-4rem)]">
          <div className="flex items-center gap-3 border-b border-border pb-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>

            <div>
              <p className="text-base font-extrabold text-foreground">
                Admin Panel
              </p>
              <p className="text-xs font-semibold text-muted-foreground">
                UNITEN Smart Queue
              </p>
            </div>
          </div>

          <nav className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <SidebarItem
              icon={LayoutDashboard}
              label="Dashboard"
              active={activeTab === "dashboard"}
              onClick={() => setActiveTab("dashboard")}
            />

            <SidebarItem
              icon={UserCog}
              label="User Management"
              active={activeTab === "users"}
              onClick={() => setActiveTab("users")}
            />

            <SidebarItem
              icon={CalendarDays}
              label="Staff Scheduling"
              active={activeTab === "scheduling"}
              onClick={() => setActiveTab("scheduling")}
            />
            
            <SidebarItem
  icon={Monitor}
  label="Queue Monitoring"
  active={activeTab === "monitoring"}
  onClick={() => setActiveTab("monitoring")}
/>
          </nav>

          <div className="mt-6 border-t border-border pt-5 lg:mt-auto">
            <Link
              to="/login"
              onClick={handleLogout}
              className="flex items-center gap-3 text-sm font-bold text-primary"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </Link>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="space-y-5">

          <header className="rounded-xl bg-card px-5 py-4 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Admin
            </p>

            <h1 className="mt-1 text-2xl font-extrabold text-foreground lg:text-3xl">
              {activeTab === "dashboard"
                ? "Dashboard Overview"
                : activeTab === "users"
                  ? "User Management"
                  : activeTab === "scheduling"
                    ? "Staff Scheduling"
                    : "Queue Monitoring"}
            </h1>
          </header>

          {/* ==================================
              DASHBOARD
          ================================== */}

          {activeTab === "dashboard" ? (
            <div className="space-y-5">

              {statsError && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                  {statsError}
                </div>
              )}

              {loadingStats && (
                <div className="rounded-xl bg-card p-5 text-sm text-muted-foreground shadow-sm">
                  Loading dashboard statistics...
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <MetricCard
                  icon={Users}
                  label="Total Staff"
                  value={stats ? String(stats.total_staff) : "—"}
                />

                <MetricCard
                  icon={BarChart3}
                  label="Total Queues Today"
                  value={stats ? String(stats.total_queues) : "—"}
                />

                <MetricCard
                  icon={CheckCircle2}
                  label="Completed Queues"
                  value={stats ? String(stats.completed_queues) : "—"}
                />

                <MetricCard
                  icon={Clock}
                  label="Waiting Queues"
                  value={stats ? String(stats.waiting_queues) : "—"}
                />

                <MetricCard
                  icon={Timer}
                  label="Currently Serving"
                  value={stats ? String(stats.serving_queues) : "—"}
                />

                <MetricCard
                  icon={ShieldCheck}
                  label="Active Counters"
                  value={
                    stats
                      ? `${stats.active_counters} / ${stats.total_counters}`
                      : "—"
                  }
                />
              </div>

              {stats && (
                <div className="rounded-xl bg-card p-5 shadow-sm">
                  <h2 className="text-base font-extrabold text-foreground">
                    Today's Queue Summary
                  </h2>

                  <p className="mt-1 text-sm text-muted-foreground">
                    Database statistics for {stats.date}
                  </p>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-muted p-4">
                      <p className="text-xs font-semibold text-muted-foreground">
                        Cancelled Queues
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-foreground">
                        {stats.cancelled_queues}
                      </p>
                    </div>

                    <div className="rounded-lg bg-muted p-4">
                      <p className="text-xs font-semibold text-muted-foreground">
                        Total Counters
                      </p>
                      <p className="mt-1 text-2xl font-extrabold text-foreground">
                        {stats.total_counters}
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-muted-foreground">
                    Dashboard automatically refreshes every 10 seconds.
                  </p>
                </div>
              )}
            </div>
          ) : activeTab === "users" ? (

            /* ==================================
               STAFF MANAGEMENT
            ================================== */

            <div className="space-y-5">

              {/* COUNTER CAPACITY SUMMARY */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {counterOptions.map((counter) => {
                  const count = getStaffCount(counter.id);
                  const full = count >= MAX_STAFF_PER_COUNTER;

                  return (
                    <div
                      key={counter.id}
                      className="rounded-xl bg-card p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-foreground">
                          {counter.name}
                        </p>

                        <Badge variant={full ? "secondary" : "outline"}>
                          {full ? "Full" : "Available"}
                        </Badge>
                      </div>

                      <p className="mt-2 text-2xl font-extrabold text-foreground">
                        {count}/{MAX_STAFF_PER_COUNTER}
                      </p>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{
                            width: `${(count / MAX_STAFF_PER_COUNTER) * 100}%`,
                          }}
                        />
                      </div>

                      <p className="mt-2 text-xs text-muted-foreground">
                        {getAvailableSlots(counter.id)} slot(s) available
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid gap-5 xl:grid-cols-[360px_1fr]">

                {/* ADD / EDIT STAFF FORM */}
                <form
                  onSubmit={editingId ? updateStaff : addStaff}
                  className="rounded-xl bg-card p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-extrabold text-foreground">
                      {editingId ? "Edit Staff" : "Add Staff"}
                    </h2>

                    {editingId && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={resetForm}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="mt-4 space-y-3">
                    <Input
                      value={form.name}
                      onChange={(e) => updateForm("name", e.target.value)}
                      placeholder="Full name"
                      required
                    />

                    <Input
                      value={form.email}
                      onChange={(e) => updateForm("email", e.target.value)}
                      placeholder="Staff email"
                      type="email"
                      required
                    />

                    {!editingId && (
                      <Input
                        value={form.password}
                        onChange={(e) =>
                          updateForm("password", e.target.value)
                        }
                        placeholder="Password (minimum 8 characters)"
                        type="password"
                        minLength={8}
                        required
                      />
                    )}

                    <label className="block text-xs font-semibold text-muted-foreground">
                      Assign to counter
                    </label>

                    <select
                      value={form.counter_id}
                      onChange={(e) => handleCounterChange(e.target.value)}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-semibold text-foreground shadow-sm outline-none focus:ring-2 focus:ring-primary/30"
                      required
                    >
                      {counterOptions.map((counter) => {
                        const count = getStaffCount(counter.id);
                        const isCurrentCounter =
                          editingId !== null &&
                          Number(form.counter_id) === counter.id;

                        const isFull =
                          count >= MAX_STAFF_PER_COUNTER &&
                          !isCurrentCounter;

                        return (
                          <option
                            key={counter.id}
                            value={counter.id}
                            disabled={isFull}
                          >
                            {counter.name} ({count}/3 staff)
                            {isFull ? " - Full" : ""}
                          </option>
                        );
                      })}
                    </select>

                    <label className="block text-xs font-semibold text-muted-foreground">
                      Assign sub-counter station
                    </label>
                    <select
                      value={form.station_code}
                      onChange={(e) => updateForm("station_code", e.target.value)}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-semibold text-foreground shadow-sm outline-none focus:ring-2 focus:ring-primary/30"
                      required
                    >
                      {getStationOptions(Number(form.counter_id)).map((station) => (
                        <option key={station.code} value={station.code} disabled={station.occupied}>
                          {form.counter_id}{station.code}{station.occupied ? " - Assigned" : ""}
                        </option>
                      ))}
                    </select>

                    <p className="text-xs text-muted-foreground">
                      Assign one unique station per staff member. Unassigned stations remain closed when no staff is scheduled.
                    </p>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={savingStaff}
                    >
                      {savingStaff
                        ? "Saving..."
                        : editingId
                          ? "Save Changes"
                          : "Add Staff"}
                    </Button>

                    {editingId && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={resetForm}
                      >
                        Cancel Editing
                      </Button>
                    )}
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground">
                    Staff accounts are saved directly to the MySQL database.
                  </p>
                </form>

                {/* STAFF LIST */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">

                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <h2 className="text-base font-extrabold text-foreground">
                      Staff List
                    </h2>

                    <Badge variant="secondary">
                      {staff.length} staff
                    </Badge>
                  </div>

                  <div className="space-y-3 px-5 pt-4">
                    {successMessage && (
                      <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm font-semibold text-green-700">
                        {successMessage}
                      </div>
                    )}

                    {staffError && (
                      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                        {staffError}
                      </div>
                    )}
                  </div>

                  {loadingStaff ? (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      Loading staff accounts from database...
                    </div>
                  ) : staff.length === 0 ? (
                    <div className="p-6 text-center text-sm text-muted-foreground">
                      No staff accounts found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/60 hover:bg-muted/60">
                            <TableHead className="font-extrabold text-foreground">
                              Staff
                            </TableHead>

                            <TableHead className="font-extrabold text-foreground">
                              Assigned Counter
                            </TableHead>

                            <TableHead className="text-right font-extrabold text-foreground">
                              Action
                            </TableHead>
                          </TableRow>
                        </TableHeader>

                        <TableBody>
                          {staff.map((user) => (
                            <TableRow key={user.id}>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-foreground">
                                    {user.name}
                                  </p>

                                  <Badge variant="outline">
                                    {user.staff_label}
                                  </Badge>
                                </div>

                                <p className="text-xs text-muted-foreground">
                                  {user.email}
                                </p>
                              </TableCell>

                              <TableCell>
                                <Badge>{user.counter}</Badge>
                              </TableCell>

                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    title="Edit staff"
                                    onClick={() => startEdit(user)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>

                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    title="Delete staff"
                                    onClick={() => deleteStaff(user)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  <div className="border-t border-border px-5 py-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={fetchStaff}
                      disabled={loadingStaff}
                    >
                      Refresh Staff List
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === "monitoring" ? (
            <QueueMonitoring getAuthHeaders={getAuthHeaders} />
          ) : (
            <StaffScheduling staff={staff} getAuthHeaders={getAuthHeaders} />
          )}
        </section>
      </div>
    </main>
  );
}



// ==========================================
// QUEUE MONITORING
// ==========================================


type CounterMonitoring = {
  counter_id: number;
  counter_name: string;
  current_serving: string | null;
  waiting_queues: number;
  completed_queues: number;
  total_queues: number;
};

function QueueMonitoring({
  getAuthHeaders,
}: {
  getAuthHeaders: () => HeadersInit;
}) {
  const [counters, setCounters] = useState<CounterMonitoring[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const loadQueues = async () => {
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/admin/queue-monitoring`,
        { headers: getAuthHeaders() }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load queue monitoring."
        );
      }

      // Laravel returns the counter information inside result.counters.
      setCounters(Array.isArray(result.counters) ? result.counters : []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueues();

    const timer = window.setInterval(loadQueues, 10000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalQueues = counters.reduce(
    (sum, counter) => sum + counter.total_queues, 0
  );

  const waitingQueues = counters.reduce(
    (sum, counter) => sum + counter.waiting_queues, 0
  );

  const servingQueues = counters.filter(
    counter => counter.current_serving !== null
  ).length;

  const completedQueues = counters.reduce(
    (sum, counter) => sum + counter.completed_queues, 0
  );

  return (
    <div className="space-y-5">
      <section className="rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">
              Live Queue Monitoring
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Monitor queue requests and their current status across all counters.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-muted-foreground">
                Updated {lastUpdated}
              </span>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={loadQueues}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={BarChart3}
          label="Total Queues"
          value={String(totalQueues)}
        />

        <MetricCard
          icon={Clock}
          label="Waiting"
          value={String(waitingQueues)}
        />

        <MetricCard
          icon={Timer}
          label="Currently Serving"
          value={String(servingQueues)}
        />

        <MetricCard
          icon={CheckCircle2}
          label="Completed"
          value={String(completedQueues)}
        />
      </div>

      <section className="overflow-hidden rounded-xl bg-card shadow-sm">
        <div className="border-b border-border p-5">
          <h3 className="font-extrabold text-foreground">
            Queue Records by Counter
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Live queue statistics retrieved from the Laravel database.
          </p>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-muted-foreground">
            Loading queue records...
          </p>
        ) : counters.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            No counter information was returned by the backend.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Counter</TableHead>
                  <TableHead>Currently Serving</TableHead>
                  <TableHead>Waiting</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead>Total Queues</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {counters.map(counter => (
                  <TableRow key={counter.counter_id}>
                    <TableCell className="font-bold">
                      {counter.counter_name}
                    </TableCell>

                    <TableCell>
                      {counter.current_serving || "—"}
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary">
                        {counter.waiting_queues}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      {counter.completed_queues}
                    </TableCell>

                    <TableCell className="font-bold">
                      {counter.total_queues}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          Automatically refreshes every 10 seconds.
        </div>
      </section>
    </div>
  );
}

// ==========================================
// STAFF SCHEDULING
// ==========================================

type ScheduleStaff = {
  id: number;
  name: string;
  email: string;
  counter_id: number;
  station_code?: string;
};

type WeeklySchedule = {
  id: number;
  user_id: number;
  day_of_week: number;
  start_time: string | null;
  end_time: string | null;
  is_working: boolean;
  user?: ScheduleStaff;
};

type CounterAvailability = {
  counter_id: number;
  counter: string;
  available_staff: number;
  maximum_staff: number;
  staff: Array<{
    id: number;
    name: string;
    email: string;
    start_time: string;
    end_time: string;
  }>;
};

const weekDays = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
];

const getLocalDate = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const getLocalTime = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

function StaffScheduling({
  staff,
  getAuthHeaders,
}: {
  staff: StaffMember[];
  getAuthHeaders: () => HeadersInit;
}) {
  const [schedules, setSchedules] = useState<WeeklySchedule[]>([]);
  const [availability, setAvailability] = useState<CounterAvailability[]>([]);
  const [selectedDate, setSelectedDate] = useState(getLocalDate());
  const [selectedTime, setSelectedTime] = useState(getLocalTime());
  const [filterCounter, setFilterCounter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingScheduleId, setEditingScheduleId] = useState<number | null>(null);
  const [scheduleView, setScheduleView] = useState<"timetable" | "manage">("timetable");

  const [weeklyForm, setWeeklyForm] = useState({
    user_id: "",
    day_of_week: ["1"] as string[],
    start_time: "09:00",
    end_time: "17:00",
  });

  const getError = (data: any, fallback: string) => {
    if (data?.message) return data.message;
    if (data?.errors) {
      const first = Object.values(data.errors).flat()[0];
      if (typeof first === "string") return first;
    }
    return fallback;
  };

  const loadSchedules = async () => {
    const response = await fetch(`${API_URL}/admin/weekly-schedules`, {
      headers: getAuthHeaders(),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(getError(data, "Unable to load weekly schedules."));
    setSchedules(data.data || []);
  };

  const loadAvailability = async (date = selectedDate, time = selectedTime) => {
    const response = await fetch(
      `${API_URL}/admin/staff-availability?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`,
      { headers: getAuthHeaders() }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(getError(data, "Unable to load counter availability."));
    setAvailability(data.counters || []);
  };

  const refreshAll = async () => {
    setLoading(true);
    setError("");
    try {
      await Promise.all([loadSchedules(), loadAvailability()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load scheduling information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAll();
    // Initial load only; filters are applied by the refresh controls and date handlers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetWeeklyForm = () => {
    setWeeklyForm({ user_id: "", day_of_week: ["1"], start_time: "09:00", end_time: "17:00" });
    setEditingScheduleId(null);
  };

  const toggleWeeklyDay = (dayValue: string) => {
    setWeeklyForm(previous => ({
      ...previous,
      day_of_week: previous.day_of_week.includes(dayValue)
        ? previous.day_of_week.filter(day => day !== dayValue)
        : [...previous.day_of_week, dayValue].sort((a, b) => Number(a) - Number(b)),
    }));
  };

  const submitWeekly = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!weeklyForm.user_id) {
      setError("Please select a staff member.");
      return;
    }
    if (weeklyForm.day_of_week.length === 0) {
      setError("Please select at least one working day.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const selectedDays = editingScheduleId
        ? weeklyForm.day_of_week.slice(0, 1)
        : weeklyForm.day_of_week;
      let savedCount = 0;

      for (const dayValue of selectedDays) {
        const dayNumber = Number(dayValue);
        const existingSchedule = schedules.find(
          item => item.user_id === Number(weeklyForm.user_id) && item.day_of_week === dayNumber
        );
        const scheduleId = editingScheduleId || existingSchedule?.id;
        const url = scheduleId
          ? `${API_URL}/admin/weekly-schedules/${scheduleId}`
          : `${API_URL}/admin/weekly-schedules`;
        const response = await fetch(url, {
          method: scheduleId ? "PUT" : "POST",
          headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: Number(weeklyForm.user_id),
            day_of_week: dayNumber,
            start_time: weeklyForm.start_time,
            end_time: weeklyForm.end_time,
            is_working: true,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          const dayName = weekDays.find(day => day.value === dayNumber)?.label || "selected day";
          throw new Error(`${dayName}: ${getError(data, "Unable to save weekly shift.")}`);
        }
        savedCount += 1;
      }

      setSuccess(`${savedCount} weekly shift${savedCount === 1 ? "" : "s"} saved successfully.`);
      resetWeeklyForm();
      await loadSchedules();
      await loadAvailability();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save weekly shifts.");
      await loadSchedules();
      await loadAvailability();
    } finally {
      setSaving(false);
    }
  };

  const editWeekly = (item: WeeklySchedule) => {
    setEditingScheduleId(item.id);
    setWeeklyForm({
      user_id: String(item.user_id),
      day_of_week: [String(item.day_of_week)],
      start_time: (item.start_time || "09:00").slice(0, 5),
      end_time: (item.end_time || "17:00").slice(0, 5),
    });
    setError("");
    setSuccess("");
  };

  const deleteWeekly = async (item: WeeklySchedule) => {
    if (!window.confirm(`Delete ${item.user?.name || "this staff member"}'s ${weekDays.find(d => d.value === item.day_of_week)?.label || ""} shift?`)) return;
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`${API_URL}/admin/weekly-schedules/${item.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(getError(data, "Unable to delete weekly shift."));
      setSuccess(data.message || "Weekly shift deleted.");
      if (editingScheduleId === item.id) resetWeeklyForm();
      await loadSchedules();
      await loadAvailability();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete weekly shift.");
    }
  };

  const changeDate = async (date: string) => {
    setSelectedDate(date);
    setError("");
    try {
      await loadAvailability(date, selectedTime);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh date information.");
    }
  };

  const changeTime = async (time: string) => {
    setSelectedTime(time);
    try {
      await loadAvailability(selectedDate, time);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to refresh availability.");
    }
  };

  const filteredSchedules = schedules.filter(item => {
    if (filterCounter === "all") return true;
    return item.user?.counter_id === Number(filterCounter);
  });

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-foreground">Staff Shift Planner</h2>
            <p className="mt-1 text-sm text-muted-foreground">Manage recurring staff shifts for each counter and station.</p>
          </div>
          <Button type="button" variant="outline" onClick={refreshAll} disabled={loading}>
            Refresh schedules
          </Button>
        </div>
      </div>

      {error && <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</div>}
      {success && <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm font-semibold text-green-700">{success}</div>}
      {loading && <div className="rounded-xl bg-card p-4 text-sm text-muted-foreground shadow-sm">Loading staff schedules...</div>}

      <div className="grid grid-cols-2 gap-2 rounded-xl bg-card p-2 shadow-sm">
        <Button
          type="button"
          variant={scheduleView === "timetable" ? "default" : "ghost"}
          className="w-full"
          onClick={() => setScheduleView("timetable")}
        >
          <CalendarDays className="mr-2 h-4 w-4" />
          Weekly Timetable
        </Button>
        <Button
          type="button"
          variant={scheduleView === "manage" ? "default" : "ghost"}
          className="w-full"
          onClick={() => setScheduleView("manage")}
        >
          <Pencil className="mr-2 h-4 w-4" />
          Manage Shifts
        </Button>
      </div>

      {scheduleView === "timetable" && (
      <section className="overflow-hidden rounded-xl bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h3 className="font-extrabold text-foreground">Weekly timetable</h3>
            <p className="text-xs text-muted-foreground">A quick view of which staff are assigned to each counter.</p>
          </div>
          <select value={filterCounter} onChange={e => setFilterCounter(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
            <option value="all">All counters</option>
            {counterOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {filteredSchedules.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">No weekly shifts have been added yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th className="px-4 py-3 font-bold text-foreground">Day</th>
                  {(filterCounter === "all" ? counterOptions : counterOptions.filter(c => c.id === Number(filterCounter))).map(counter => (
                    <th key={counter.id} className="px-4 py-3 font-bold text-foreground">{counter.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weekDays.map(day => {
                  const visibleCounters = filterCounter === "all"
                    ? counterOptions
                    : counterOptions.filter(c => c.id === Number(filterCounter));
                  return (
                    <tr key={day.value} className="border-b last:border-0 align-top">
                      <td className="whitespace-nowrap px-4 py-4 font-bold text-foreground">{day.label}</td>
                      {visibleCounters.map(counter => {
                        const cellSchedules = filteredSchedules.filter(item =>
                          item.day_of_week === day.value && item.user?.counter_id === counter.id
                        );
                        return (
                          <td key={counter.id} className="min-w-[150px] px-2 py-2">
                            {cellSchedules.length === 0 ? (
                              <span className="text-xs text-muted-foreground">Closed</span>
                            ) : (
                              <div className="space-y-1">
                                {cellSchedules.map(item => (
                                  <div key={item.id} className="rounded-md border border-border bg-background px-2 py-1.5">
                                    <p className="font-semibold text-foreground">{item.user?.station_code ? `Counter ${counter.id}${item.user.station_code}` : `Counter ${counter.id}`} · {item.user?.name || `Staff #${item.user_id}`}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                      {item.is_working ? `${(item.start_time || "").slice(0, 5)}–${(item.end_time || "").slice(0, 5)}` : "Off"}
                                    </p>
                                    <div className="mt-1 flex justify-end gap-1">
                                      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => editWeekly(item)} title="Edit shift"><Pencil className="h-3.5 w-3.5" /></Button>
                                      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteWeekly(item)} title="Delete shift"><Trash2 className="h-3.5 w-3.5" /></Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          Select a counter filter to view its weekly schedule in a narrower layout. Edit or delete a shift using the icons in its cell.
        </div>
      </section>
      )}



      {scheduleView === "manage" && (
      <>
      <section className="rounded-xl bg-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-foreground">Counter availability</h3>
            <p className="text-sm text-muted-foreground">Staff scheduled to work at the selected date and time.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-muted-foreground">Date
              <Input type="date" value={selectedDate} onChange={e => changeDate(e.target.value)} />
            </label>
            <label className="text-xs font-semibold text-muted-foreground">Time
              <Input type="time" value={selectedTime} onChange={e => changeTime(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {availability.map(counter => (
            <div key={counter.counter_id} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-foreground">{counter.counter}</p>
                <Badge variant={counter.available_staff > 0 ? "default" : "secondary"}>{counter.available_staff > 0 ? "Available" : "No staff"}</Badge>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-foreground">{counter.available_staff}/{counter.maximum_staff}</p>
              <p className="mt-1 text-xs text-muted-foreground">Staff on shift</p>
              <div className="mt-3 space-y-1">
                {counter.staff.length ? counter.staff.map(member => (
                  <p key={member.id} className="text-xs text-muted-foreground">{member.name} · {member.start_time.slice(0, 5)}–{member.end_time.slice(0, 5)}</p>
                )) : <p className="text-xs text-muted-foreground">No staff scheduled at this time.</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-5">
        <form onSubmit={submitWeekly} className="rounded-xl bg-card p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-foreground">{editingScheduleId ? "Edit weekly shift" : "Add weekly shift"}</h3>
              <p className="text-xs text-muted-foreground">Repeats every week until changed.</p>
            </div>
            {editingScheduleId && <Button type="button" size="sm" variant="outline" onClick={resetWeeklyForm}>Cancel</Button>}
          </div>
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-muted-foreground">Staff member
              <select required value={weeklyForm.user_id} onChange={e => setWeeklyForm(p => ({ ...p, user_id: e.target.value }))} className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground">
                <option value="">Select staff</option>
                {staff.map(member => <option key={member.id} value={member.id}>{member.name} — Counter {member.counter_id}</option>)}
              </select>
            </label>
            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">Working days</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {weekDays.map(day => (
                  <label key={day.value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      checked={weeklyForm.day_of_week.includes(String(day.value))}
                      disabled={Boolean(editingScheduleId)}
                      onChange={() => toggleWeeklyDay(String(day.value))}
                      className="h-4 w-4 accent-primary"
                    />
                    {day.label}
                  </label>
                ))}
              </div>
              {editingScheduleId && <p className="mt-1 text-xs text-muted-foreground">When editing an existing shift, its day stays the same. Select multiple days when adding a new schedule.</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-muted-foreground">Start time<Input className="mt-1" type="time" required value={weeklyForm.start_time} onChange={e => setWeeklyForm(p => ({ ...p, start_time: e.target.value }))} /></label>
              <label className="text-xs font-semibold text-muted-foreground">End time<Input className="mt-1" type="time" required value={weeklyForm.end_time} onChange={e => setWeeklyForm(p => ({ ...p, end_time: e.target.value }))} /></label>
            </div>
            <p className="text-xs text-muted-foreground">Select all the days this staff member normally works. The same hours will apply to every selected day. You can assign different days and hours to other staff members.</p>
            <Button className="w-full" type="submit" disabled={saving || staff.length === 0 || (!editingScheduleId && weeklyForm.day_of_week.length === 0)}>{saving ? "Saving..." : editingScheduleId ? "Save weekly shift" : "Save schedule"}</Button>
          </div>
        </form>


      </div>



      <p className="text-xs text-muted-foreground">Availability is calculated from the saved shift schedule for the selected date and time. It represents scheduled staff, not a live attendance check-in.</p>
      </>
      )}
    </div>
  );
}


// ==========================================
// SIDEBAR COMPONENT
// ==========================================

function SidebarItem({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: typeof LayoutDashboard;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-bold transition ${
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

// ==========================================
// DASHBOARD METRIC CARD
// ==========================================

function MetricCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-card p-5 shadow-sm">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>

      <p className="mt-5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>

      <p className="mt-2 text-3xl font-extrabold text-foreground">
        {value}
      </p>
    </div>
  );
}
