<?php

namespace App\Console\Commands;

use App\Models\Queue;
use App\Notifications\QueueStatusNotification;
use Illuminate\Console\Command;

class SendQueueProgressNotifications extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'queue:send-progress-notifications';

    /**
     * The console command description.
     */
    protected $description = 'Send almost-your-turn and queue-delay notifications to students.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        Queue::query()
            ->where('status', 'waiting')
            ->whereDate('created_at', today())
            ->with('user')
            ->orderBy('id')
            ->chunkById(100, function ($queues): void {
                foreach ($queues as $queue) {
                    $student = $queue->user;

                    if (!$student) {
                        continue;
                    }

                    // Match QueueController::myQueue: only earlier waiting
                    // tickets count as people ahead. Serving students occupy
                    // staff capacity, but are not waiting in the line.
                    $peopleAhead = Queue::query()
                        ->where('counter_id', $queue->counter_id)
                        ->whereDate('created_at', today())
                        ->where('id', '<', $queue->id)
                        ->where('status', 'waiting')
                        ->count();

                    // Notify once when no waiting tickets remain ahead.
                    if (
                        $peopleAhead === 0 &&
                        $queue->almost_turn_notified_at === null
                    ) {
                        $student->notify(
                            new QueueStatusNotification(
                                'You’re Next!',
                                $this->firstName($student->name) . ', queue ' . $queue->queue_number .
                                    ': it can be anytime now! You’re next in line. Please stay nearby.',
                                $queue->id
                            )
                        );

                        $queue->forceFill([
                            'almost_turn_notified_at' => now(),
                        ])->save();

                        $this->info(
                            'Almost-your-turn notification sent for ' .
                            $queue->queue_number
                        );
                    }

                    // Alert once when elapsed waiting time exceeds the original
                    // estimate by the configured five-minute grace period.
                    if (
                        $queue->estimated_wait_minutes !== null &&
                        $queue->delay_alert_sent_at === null
                    ) {
                        $delayThreshold = $queue->created_at->copy()
                            ->addMinutes((int) $queue->estimated_wait_minutes + 5);

                        if (now()->greaterThanOrEqualTo($delayThreshold)) {
                            $student->notify(
                                new QueueStatusNotification(
                                    'Your Queue Is Slightly Delayed',
                                    $this->firstName($student->name) . ', queue ' . $queue->queue_number .
                                        ' is taking a little longer than expected. Please stay nearby; we’ll notify you when it’s your turn.',
                                    $queue->id
                                )
                            );

                            $queue->forceFill([
                                'delay_alert_sent_at' => now(),
                            ])->save();

                            $this->info(
                                'Queue-delay notification sent for ' .
                                $queue->queue_number
                            );
                        }
                    }
                }
            });

        return self::SUCCESS;
    }

    private function firstName(string $fullName): string
    {
        $parts = preg_split('/\s+/', trim($fullName));
        return $parts[0] ?? 'Student';
    }
}
