import { createFileRoute, useSearch } from "@tanstack/react-router";
import { QueueConfirmation } from "@/components/QueueConfirmation";
import { z } from "zod";

const searchSchema = z.object({
  counter: z.string().optional(),
});

export const Route = createFileRoute("/queue-confirmation")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Queue Confirmation — Your Queue Has Been Requested" },
      {
        name: "description",
        content:
          "Your queue number has been confirmed. View your counter, estimated waiting time, and people ahead.",
      },
    ],
  }),
  component: ConfirmationPage,
});

function ConfirmationPage() {
  const { counter } = useSearch({ from: "/queue-confirmation" });
  return <QueueConfirmation counter={counter ?? "2"} />;
}
