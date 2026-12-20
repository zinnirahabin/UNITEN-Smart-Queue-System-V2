import { createFileRoute } from "@tanstack/react-router";
import { Profile } from "@/components/Profile";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — UNITEN Smart Queue" },
      {
        name: "description",
        content:
          "View your account info, manage settings, change password, and securely log out of UNITEN Smart Queue.",
      },
    ],
  }),
  component: () => <Profile />,
});
