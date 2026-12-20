import { createFileRoute } from "@tanstack/react-router";
import { Signup } from "@/components/Signup";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign Up — UNITEN Smart Queue" },
      {
        name: "description",
        content: "Create your UNITEN Smart Queue account to request and track queue numbers.",
      },
    ],
  }),
  component: () => <Signup />,
});
