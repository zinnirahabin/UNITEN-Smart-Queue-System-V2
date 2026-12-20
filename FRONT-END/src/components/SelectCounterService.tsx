import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Info, X } from "lucide-react";
import { useState } from "react";

type Counter = {
  id: string;
  title: string;
  description: string;
  details?: string;
};

type AuthUser = {
  id?: number;
  name?: string;
  student_id?: string;
  studentId?: string;
  email?: string;
  role?: string;
  user?: AuthUser;
  student?: AuthUser;
  data?: AuthUser;
};

// Counter services
const counters: Counter[] = [
  {
    id: "1",
    title: "COUNTER 1",
    description: "New Applications & Admission",
    details:
      "New Application, Admission Inquiries, Offer Letter, Certify Document regarding new intake",
  },
  {
    id: "2",
    title: "COUNTER 2",
    description: "Student Records & Academic Matters",
    details:
      "Updating Student Record/Registration, Confirmation Letter, Exam Result/Progress Report, withdrawal, graduation matters",
  },
  {
    id: "3",
    title: "COUNTER 3",
    description: "ID Cards & Parking Services",
    details:
      "ID Card, Car Sticker, Parking Card, Security Inquiries",
  },
  {
    id: "4",
    title: "COUNTER 4",
    description: "Residency, Insurance & Banking",
    details:
      "Residency & Insurance Inquiries, Bank Account Opening Guide",
  },
  {
    id: "5",
    title: "COUNTER 5",
    description: "Financial & Scholarship Matters",
    details:
      "Financial, Scholarship, documents collection",
  },
];

// Get the actual Student ID from saved login information
function getStudentId(): string {
  try {
    const savedUser =
      localStorage.getItem("authUser") ||
      localStorage.getItem("user");

    if (!savedUser) return "Student ID unavailable";

    const parsed = JSON.parse(savedUser) as AuthUser;

    const findId = (user?: AuthUser): string | null => {
      if (!user) return null;

      const id = user.student_id || user.studentId;

      if (typeof id === "string" && id.trim()) {
        return id.trim();
      }

      return (
        findId(user.user) ||
        findId(user.student) ||
        findId(user.data)
      );
    };

    return findId(parsed) || "Student ID unavailable";
  } catch {
    return "Student ID unavailable";
  }
}

export function SelectCounterService() {
  const navigate = useNavigate();

  const [selected, setSelected] = useState<string | null>(null);
  const [activeCounter, setActiveCounter] =
    useState<Counter | null>(null);

  const studentId = getStudentId();

  const handleCounterClick = (counter: Counter) => {
    setSelected(counter.id);
    setActiveCounter(counter);
  };

  return (
    <div className="min-h-screen bg-background flex justify-center">
      <div
        className="relative w-full max-w-md min-h-screen pb-28"
        style={{ backgroundImage: "var(--gradient-hero)" }}
      >
        {/* Top white card */}
        <div className="bg-background rounded-b-[2.5rem] px-5 pt-12 pb-7">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              aria-label="Back"
              className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>

            <h1 className="text-base font-bold text-foreground">
              Select Counter Service
            </h1>

            <button
              aria-label="Info"
              onClick={() =>
                setActiveCounter({
                  id: "info",
                  title: "Counter Services",
                  description:
                    "Choose the counter that provides the service you need. You can view the service details before confirming your selection.",
                })
              }
              className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
            >
              <Info className="h-5 w-5" />
            </button>
          </div>

          {/* Student ID */}
          <div className="mt-6 rounded-full border border-border bg-card px-6 py-5">
            <p className="text-lg text-foreground font-normal">
              Student ID:{" "}
              <span className="font-semibold">
                {studentId}
              </span>
            </p>
          </div>
        </div>

        {/* Progress dots */}
        <div className="px-5 mt-5 flex justify-center gap-2">
          <span className="h-1.5 w-10 rounded-full bg-white" />
          <span className="h-1.5 w-10 rounded-full bg-white/40" />
          <span className="h-1.5 w-10 rounded-full bg-white/40" />
          <span className="h-1.5 w-10 rounded-full bg-white/40" />
        </div>

        {/* Counter selection */}
        <div className="px-5 mt-6">
          <h2 className="text-white font-bold text-base mb-3">
            Select Services:
          </h2>

          <div className="space-y-3">
            {counters.map((c) => {
              const isActive = selected === c.id;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCounterClick(c)}
                  className={`w-full text-left bg-card rounded-2xl p-4 transition active:scale-[0.99] ${
                    isActive ? "ring-2 ring-white" : ""
                  }`}
                  style={{ boxShadow: "var(--shadow-soft)" }}
                >
                  <p className="text-sm font-semibold text-primary tracking-wide">
                    {c.title}
                  </p>

                  {/* Short description on main page */}
                  <p className="text-sm font-normal text-[#666666] mt-2 leading-relaxed">
                    {c.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Confirm button */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md px-5 py-4 bg-gradient-to-t from-background/90 to-transparent">
          <button
            disabled={!selected}
            onClick={() =>
              navigate({
                to: "/queue-confirmation",
                search: { counter: selected ?? undefined },
              })
            }
            className="ml-auto block bg-primary text-primary-foreground font-semibold px-8 py-3 rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition hover:bg-primary/90"
          >
            Confirm
          </button>
        </div>

        {/* Counter details popup */}
        {activeCounter && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5"
            onClick={() => setActiveCounter(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="counter-dialog-title"
              className="w-full max-w-sm rounded-3xl bg-background p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Popup header */}
              <div className="flex items-center justify-between mb-5">
                <h2
                  id="counter-dialog-title"
                  className="text-lg font-bold text-foreground"
                >
                  {activeCounter.title}
                </h2>

                <button
                  type="button"
                  aria-label="Close popup"
                  onClick={() => setActiveCounter(null)}
                  className="h-9 w-9 rounded-full flex items-center justify-center text-muted-foreground hover:bg-muted transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Full service details */}
              <div className="rounded-2xl bg-card border border-border p-4">
                <p className="text-sm font-semibold text-primary mb-2">
                  Available Services
                </p>

                <p className="text-sm font-normal text-[#666666] leading-relaxed">
                  {activeCounter.details ||
                    activeCounter.description}
                </p>
              </div>

              <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                Please make sure this counter provides the
                service you need before confirming your selection.
              </p>

              {/* Popup actions */}
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setActiveCounter(null)}
                  className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted transition"
                >
                  Close
                </button>

                {activeCounter.id !== "info" && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(activeCounter.id);
                      setActiveCounter(null);
                    }}
                    className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition"
                  >
                    Select This Counter
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
