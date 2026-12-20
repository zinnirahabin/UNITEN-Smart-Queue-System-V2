import { createFileRoute } from "@tanstack/react-router";
import { SelectCounterService } from "@/components/SelectCounterService";

export const Route = createFileRoute("/request-queue")({
  head: () => ({
    meta: [
      { title: "Request Queue Number — Select Counter Service" },
      {
        name: "description",
        content:
          "Choose the counter service that fits your need and request your queue number instantly.",
      },
    ],
  }),
  component: RequestQueuePage,
});

function RequestQueuePage() {
  return <SelectCounterService />;
}
