import { createFileRoute } from "@tanstack/react-router";
import { QueueHome } from "@/components/QueueHome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Queue System — Track Your Turn in Real Time" },
      {
        name: "description",
        content:
          "Request a queue number, monitor live queue status, and never miss your turn with our real-time mobile queue system.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <QueueHome />;
}
