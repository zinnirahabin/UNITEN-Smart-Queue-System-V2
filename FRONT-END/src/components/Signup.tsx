import { API_URL } from "../lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

export function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    userId: "",
    email: "",
    password: "",
    confirm: "",
  });

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((p) => ({ ...p, [key]: e.target.value }));

 
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [success, setSuccess] = useState("");

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError("");
  setSuccess("");

  if (form.password !== form.confirm) {
    setError("Passwords do not match.");
    return;
  }

  setLoading(true);

  try {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
  name: form.fullName.trim(),
  student_id: form.userId.trim(),
  email: form.email.trim(),
  password: form.password,
  password_confirmation: form.confirm,
}),
    });

    const result = await response.json();

    if (!response.ok) {
      const validationErrors = result.errors
        ? Object.values(result.errors).flat().join(" ")
        : result.message;

      throw new Error(validationErrors || "Registration failed.");
    }

    setSuccess("Account created successfully! Redirecting to login...");
    setForm({
  fullName: "",
  userId: "",
  email: "",
  password: "",
  confirm: "",
});

    setTimeout(() => navigate({ to: "/login" }), 1200);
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
    <div
      className="min-h-screen flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10"
      style={{ backgroundImage: "var(--gradient-hero)" }}
    >
      <div className="relative w-full max-w-md lg:max-w-5xl lg:min-h-[640px] lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:overflow-hidden lg:rounded-[2rem] lg:bg-card/95 lg:text-foreground lg:shadow-2xl">
        <div className="hidden lg:flex flex-col justify-between p-10 text-white" style={{ backgroundImage: "var(--gradient-hero)" }}>
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-white/80">Join queue faster</p>
            <h1 className="mt-4 text-5xl font-extrabold leading-tight tracking-tight">Create your student queue account</h1>
          </div>
          <p className="max-w-sm text-sm leading-6 text-white/85">
            Designed for mobile queue requests while staying comfortable on tablets and desktops.
          </p>
        </div>

      <div className="relative flex min-h-[calc(100vh-4rem)] flex-col px-7 pt-10 pb-10 text-white lg:min-h-0 lg:justify-center lg:px-10 lg:text-foreground">
        <h1 className="text-center text-2xl font-extrabold tracking-tight lg:text-3xl">
            UNITEN Smart Queue
          </h1>

        <div className="mt-6 flex flex-col items-center">
          <div className="h-24 w-24 rounded-full bg-card/95 flex items-center justify-center shadow-xl">
            <div className="text-center px-2">
              <p className="text-[9px] font-extrabold leading-tight text-[oklch(0.35_0.18_260)]">
                UNIVERSITI
                <br />
                TENAGA
                <br />
                NASIONAL
              </p>
              <div className="mt-1 h-1.5 w-10 mx-auto rounded-full bg-primary" />
            </div>
          </div>
          <p className="mt-2 text-xs italic text-white/90 lg:text-muted-foreground">The Energy University</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {error && (
  <p className="rounded-lg bg-red-100 p-3 text-sm text-red-700">
    {error}
  </p>
)}

{success && (
  <p className="rounded-lg bg-green-100 p-3 text-sm text-green-700">
    {success}
  </p>
)}          <Field
  label="Full Name"
  value={form.fullName}
  onChange={update("fullName")}
/>
          <Field label="User ID" value={form.userId} onChange={update("userId")} />
          <Field label="Email" type="email" value={form.email} onChange={update("email")} />
          <Field
            label="Password"
            type="password"
            value={form.password}
            onChange={update("password")}
          />
          <Field
            label="Confirm Password"
            type="password"
            value={form.confirm}
            onChange={update("confirm")}
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-white text-primary font-bold py-3 text-sm shadow-lg transition hover:bg-white/90 mt-2"
          >
            
          {loading ? "Creating account..." : "Sign Up"}

          </button>

          <div className="text-center pt-1">
            <Link
              to="/"
              className="text-sm font-medium text-white/95 hover:text-white underline-offset-4 hover:underline lg:text-primary"
            >
              Sign in as a guest
            </Link>
          </div>

          <div className="text-center">
            <Link
              to="/login"
              className="text-xs text-white/80 hover:text-white underline-offset-4 hover:underline lg:text-muted-foreground"
            >
              Already have an account? Login
            </Link>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        className="w-full rounded-xl bg-card px-4 py-3 text-foreground text-sm outline-none focus:ring-2 focus:ring-white/60 lg:border lg:border-input lg:focus:ring-primary/30"
      />
    </div>
  );
}
