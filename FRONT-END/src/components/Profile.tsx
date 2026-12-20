import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Home,
  IdCard,
  Info,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Ticket,
  User,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";

type StudentProfile = {
  id?: number;
  name: string;
  studentId: string;
  email: string;
};

function getStudentProfile(): StudentProfile {
  try {
    const savedUser = localStorage.getItem("authUser");

    if (!savedUser) {
      return {
        name: "Student",
        studentId: "",
        email: "",
      };
    }

    const parsed = JSON.parse(savedUser);

    // Support both direct user objects and Laravel's { user: {...} } response
    const user = parsed.user ?? parsed;

    return {
      id: user.id,
      name: user.name ?? "Student",
      studentId: user.student_id ?? user.studentId ?? "",
      email: user.email ?? "",
    };
  } catch (error) {
    console.error("Unable to load student profile:", error);

    return {
      name: "Student",
      studentId: "",
      email: "",
    };
  }
}

export function Profile() {
  const navigate = useNavigate();

  // Load the currently authenticated student
  const [profile, setProfile] = useState<StudentProfile>(
    getStudentProfile
  );

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(profile);

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    localStorage.removeItem("demoUserRole");
    localStorage.removeItem("demoStaffName");
    localStorage.removeItem("demoStaffCounter");
    localStorage.removeItem("currentStudentQueue");

    navigate({ to: "/login" });
  };

  const startEdit = () => {
    setDraft(profile);
    setIsEditing(true);
  };

  const saveEdit = () => {
    setProfile(draft);
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setDraft(profile);
    setIsEditing(false);
  };

  const initial = (profile.name.trim()[0] || "U").toUpperCase();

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
            My Profile
          </h1>

          <button
            aria-label="Info"
            className="h-10 w-10 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition"
          >
            <Info className="h-5 w-5" />
          </button>
        </div>

        {/* User card */}
        <section className="px-5 mt-2">
          <div
            className="rounded-3xl p-6 text-white relative"
            style={{
              backgroundImage: "var(--gradient-hero)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            {/* Edit / Save controls */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              {!isEditing ? (
                <button
                  onClick={startEdit}
                  aria-label="Edit profile"
                  className="h-9 px-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-semibold hover:bg-white/30 transition"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              ) : (
                <>
                  <button
                    onClick={cancelEdit}
                    aria-label="Cancel"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/30 transition"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <button
                    onClick={saveEdit}
                    aria-label="Save"
                    className="h-9 px-3 inline-flex items-center gap-1.5 rounded-full bg-white text-primary text-xs font-bold hover:bg-white/90 transition"
                  >
                    <Check className="h-4 w-4" />
                    Save
                  </button>
                </>
              )}
            </div>

            {/* Student information */}
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-2xl font-extrabold">
                {initial}
              </div>

              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight truncate">
                  {profile.name}
                </p>

                <p className="text-xs text-white/85 mt-0.5">
                  Student • UNITEN
                </p>
              </div>
            </div>

            {/* Editable details */}
            <div className="mt-5 space-y-2.5">
              <EditableRow
                icon={UserRound}
                label="Name"
                value={isEditing ? draft.name : profile.name}
                editing={isEditing}
                onChange={(v) =>
                  setDraft({ ...draft, name: v })
                }
              />

              <EditableRow
                icon={IdCard}
                label="Student ID"
                value={isEditing ? draft.studentId : profile.studentId}
                editing={isEditing}
                onChange={(v) =>
                  setDraft({ ...draft, studentId: v })
                }
              />

              <EditableRow
                icon={Mail}
                label="Email"
                value={isEditing ? draft.email : profile.email}
                editing={isEditing}
                type="email"
                onChange={(v) =>
                  setDraft({ ...draft, email: v })
                }
              />
            </div>
          </div>
        </section>

        {/* Account Settings */}
        <section className="px-5 mt-6">
          <h2 className="text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
            Account Settings
          </h2>

          <div
            className="bg-card rounded-2xl overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <SettingsRow
              icon={Pencil}
              label="Edit Profile"
              onClick={startEdit}
            />

            <div className="border-t border-border" />

            <SettingsRow
              icon={KeyRound}
              label="Change Password"
            />
          </div>
        </section>

        {/* Logout */}
        <section className="px-5 mt-6">
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm shadow-lg transition hover:bg-primary/90"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </section>

        {/* Bottom navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border px-6 py-3 flex justify-around items-center">
          <NavItem icon={Home} label="Home" to="/" />

          <NavItem
            icon={Ticket}
            label="Queue"
            to="/queue-status"
          />

          <NavItem
            icon={User}
            label="Profile"
            to="/profile"
            active
          />
        </nav>
      </div>
    </div>
  );
}

function EditableRow({
  icon: Icon,
  label,
  value,
  editing,
  onChange,
  type = "text",
}: {
  icon: typeof UserRound;
  label: string;
  value: string;
  editing: boolean;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-3.5 py-2.5">
      <div className="h-9 w-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wider text-white/70 leading-tight">
          {label}
        </p>

        {editing ? (
          <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-transparent border-b border-white/40 focus:border-white outline-none text-sm font-semibold leading-tight text-white placeholder-white/60 py-0.5"
          />
        ) : (
          <p className="text-sm font-semibold leading-tight truncate">
            {value || "-"}
          </p>
        )}
      </div>
    </div>
  );
}

function SettingsRow({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Pencil;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-4 text-left hover:bg-muted transition"
    >
      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
        <Icon className="h-5 w-5" />
      </div>

      <span className="flex-1 text-sm font-semibold text-foreground">
        {label}
      </span>

      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </button>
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
