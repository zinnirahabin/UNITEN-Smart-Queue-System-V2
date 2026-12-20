import { createFileRoute } from "@tanstack/react-router";
import { Login } from "@/components/Login";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Login — UNITEN Smart Queue" },
      {
        name: "description",
        content: "Sign in to UNITEN Smart Queue with your User ID and password.",
      },
    ],
  }),
  component: () => <Login />,
});
