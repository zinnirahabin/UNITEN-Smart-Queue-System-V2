import { createFileRoute } from "@tanstack/react-router";
import { QueueStatus } from "@/components/QueueStatus";

export const Route = createFileRoute("/queue-status")({
  head: () => ({
    meta: [
      { title: "My Queue Status — Track Your Turn" },
      {
        name: "description",
        content:
          "View your queue number, counter, status, people ahead, and estimated waiting time in real time.",
      },
    ],
  }),
  component: QueueStatusPage,
});

function QueueStatusPage() {
  return <QueueStatus />;
}
