import { API_URL } from "../lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export function Login() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Clear previous login information
      localStorage.removeItem("authToken");
      localStorage.removeItem("authUser");
      localStorage.removeItem("demoUserRole");
      localStorage.removeItem("demoStaffName");
      localStorage.removeItem("demoStaffCounter");

      const enteredId = userId.trim();
      const isEmail = enteredId.includes("@");

      // Determine login type
      let endpoint = "";
      let requestBody: Record<string, string> = {};

      if (enteredId.toLowerCase() === "admin@uniten.edu.my") {
        // Admin Login
        endpoint = `${API_URL}/admin/login`;

        requestBody = {
          email: enteredId,
          password,
        };
      } else if (isEmail) {
        // Staff Login
        endpoint = `${API_URL}/staff/login`;

        requestBody = {
          email: enteredId,
          password,
        };
      } else {
        // Student Login
        endpoint = `${API_URL}/login`;

        requestBody = {
          student_id: enteredId,
          password,
        };
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      // Save Laravel authentication information
      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authUser", JSON.stringify(data.user));
      localStorage.setItem("demoUserRole", data.user.role);

      // Redirect according to user role
      if (data.user.role === "admin") {
        navigate({ to: "/admin-dashboard" });
        return;
      }

      if (data.user.role === "staff") {
        localStorage.setItem("demoStaffName", data.user.name);
        localStorage.setItem(
          "demoStaffCounter",
          `Counter ${data.user.counter_id}`
        );

        navigate({ to: "/staff-dashboard" });
        return;
      }

      if (data.user.role === "student") {
        navigate({ to: "/" });
        return;
      }

      throw new Error("Your account does not have a valid role.");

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8 sm:px-6 lg:px-10">
      <div className="relative w-full max-w-md rounded-3xl bg-card/95 px-6 py-9 text-foreground shadow-2xl sm:px-8 lg:max-w-lg lg:px-12 lg:py-12">

        <h1 className="text-center text-2xl font-extrabold tracking-tight lg:text-3xl">
          UNITEN Smart Queue
        </h1>

        <div className="mt-8 flex flex-col items-center lg:mt-7">
          <div className="h-28 w-28 rounded-full bg-card/95 flex items-center justify-center shadow-xl">
            <div className="text-center px-2">
              <p className="text-[10px] font-extrabold leading-tight text-[oklch(0.35_0.18_260)]">
                UNIVERSITI
                <br />
                TENAGA
                <br />
                NASIONAL
              </p>
              <div className="mt-1 h-1.5 w-12 mx-auto rounded-full bg-primary" />
            </div>
          </div>

          <p className="mt-3 text-xs italic text-muted-foreground">
            The Energy University
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-10 space-y-5">
          <div>
            <label
              htmlFor="userId"
              className="block text-sm font-semibold mb-2"
            >
              Student ID / Staff Email / Admin Email
            </label>

            <input
              id="userId"
              type="text"
              value={userId}
              onChange={(e) => {
                setUserId(e.target.value);
                setError("");
              }}
              className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Enter your Student ID or Email"
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold mb-2"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <p className="rounded-xl bg-destructive/15 px-4 py-3 text-sm font-semibold text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-primary-foreground shadow-lg transition hover:bg-primary/90 disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className="text-center pt-2">
            <Link
              to="/signup"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              No account? Sign up here
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
