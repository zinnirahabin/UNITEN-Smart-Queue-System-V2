import { createFileRoute } from "@tanstack/react-router";
import { StaffDashboard } from "@/components/StaffDashboard";

export const Route = createFileRoute("/staff-dashboard")({
  head: () => ({
    meta: [
      { title: "Staff Dashboard — UNITEN Smart Queue" },
      {
        name: "description",
        content: "Staff dashboard for managing queue numbers, current serving ticket, and upcoming queue list.",
      },
    ],
  }),
  component: StaffDashboard,
});