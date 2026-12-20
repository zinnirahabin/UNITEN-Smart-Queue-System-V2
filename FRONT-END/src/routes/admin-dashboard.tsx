import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboard } from "@/components/AdminDashboard";

export const Route = createFileRoute("/admin-dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — UNITEN Smart Queue" },
      {
        name: "description",
        content:
          "View queue system overview metrics and manage Smart Queue users, roles, and access.",
      },
    ],
  }),
  component: () => <AdminDashboard />,
});