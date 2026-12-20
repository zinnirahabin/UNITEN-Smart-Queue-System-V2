import { createFileRoute } from "@tanstack/react-router";
import { Notifications } from "@/components/Notifications";

export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Queue Updates" },
      {
        name: "description",
        content: "View in-app notifications about your queue status and people ahead.",
      },
    ],
  }),
  component: Notifications,
});
