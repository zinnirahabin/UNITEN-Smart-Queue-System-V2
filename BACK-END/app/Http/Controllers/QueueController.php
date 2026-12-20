<?php

namespace App\Http\Controllers;

use App\Models\Queue;
use App\Models\User;
use App\Models\StaffDailyOverride;
use App\Models\StaffWeeklySchedule;
use Carbon\Carbon;
use App\Notifications\QueueStatusNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueController extends Controller
{
    // ==========================================
    // STUDENT FUNCTIONS
    // ==========================================

    // Create a new queue
    public function store(Request $request)
    {
        $validated = $request->validate([
            'counter_id' => 'required|exists:counters,id',
            'service_type' => 'required|string|max:255',
        ]);

        $userId = $request->user()->id;

        $queue = DB::transaction(function () use ($validated, $userId) {
            $counterId = (int) $validated['counter_id'];

            // Generate the next queue number for this counter today.
            $queueCount = Queue::where('counter_id', $counterId)
                ->whereDate('created_at', today())
                ->lockForUpdate()
                ->count();

            $nextNumber = $queueCount + 1;

            // Count all students ahead in the shared queue, including
            // students already being served at another station.
            $peopleAhead = Queue::where('counter_id', $counterId)
                ->whereDate('created_at', today())
                ->whereIn('status', ['waiting', 'serving'])
                ->count();

            // Count staff scheduled to work at this counter right now.
            $scheduledStaffCount = User::where('role', 'staff')
                ->where('counter_id', $counterId)
                ->get(['id'])
                ->filter(fn ($staffMember) => $this->staffIsScheduledNow($staffMember->id))
                ->count();

            // Estimate approximately 5 minutes per service slot.
            // Multiple scheduled staff can serve students concurrently.
            $availableCapacity = max($scheduledStaffCount, 1);
            $estimatedWaitMinutes = (int) (
                ceil($peopleAhead / $availableCapacity) * 5
            );

            return Queue::create([
                'user_id' => $userId,
                'counter_id' => $counterId,
                'queue_number' => 'C' . $counterId . '-'
                    . str_pad($nextNumber, 3, '0', STR_PAD_LEFT),
                'service_type' => $validated['service_type'],
                'status' => 'waiting',
                'estimated_wait_minutes' => $estimatedWaitMinutes,
            ]);
        }, 3);

        // Notify the student that the queue request was successful.
        $studentName = $this->firstName($request->user()->name);
        $request->user()->notify(
            new QueueStatusNotification(
                'Queue Request Successful',
                $studentName . ', you are registered! Queue ' . $queue->queue_number .
                    ' is now waiting. Estimated wait: approximately ' .
                    $queue->estimated_wait_minutes . ' minutes.',
                $queue->id
            )
        );

        return response()->json([
            'message' => 'Queue created successfully.',
            'data' => $queue,
        ], 201);
    }

    // View queues for general display
    public function index(Request $request)
    {
        $query = Queue::whereDate('created_at', today())
            ->orderBy('id', 'desc');

        if ($request->query('counter_id')) {
            $query->where('counter_id', $request->query('counter_id'));
        }

        $queues = $query->with('calledByStaff:id,name')->get();
        $queues->transform(function ($queue) {
            $queue->station_label = $this->stationLabelForStaff($queue->called_by_staff_id, $queue->counter_id);
            return $queue;
        });

        return response()->json([
            'data' => $queues,
        ]);
    }

    // View the authenticated student's queues
    public function myQueue(Request $request)
    {
        $queues = Queue::where('user_id', $request->user()->id)
            ->whereDate('created_at', today())
            ->whereIn('status', ['waiting', 'serving', 'completed'])
            ->with('calledByStaff:id,name')
            ->orderBy('id', 'desc')
            ->get();

        $queues->transform(function ($queue) {
            $peopleAhead = 0;
            $estimatedMinutes = 0;

            if ($queue->status === 'waiting') {
                // Only earlier students who are still waiting are ahead in line.
                $peopleAhead = Queue::where('counter_id', $queue->counter_id)
                    ->whereDate('created_at', today())
                    ->where('id', '<', $queue->id)
                    ->where('status', 'waiting')
                    ->count();

                // Students already being served occupy staff capacity too.
                $currentlyServing = Queue::where('counter_id', $queue->counter_id)
                    ->whereDate('created_at', today())
                    ->where('status', 'serving')
                    ->count();

                $scheduledStaffCount = User::where('role', 'staff')
                    ->where('counter_id', $queue->counter_id)
                    ->get(['id'])
                    ->filter(fn ($staffMember) => $this->staffIsScheduledNow($staffMember->id))
                    ->count();

                // Keep a conservative one-staff fallback when no shift is active.
                $capacity = max($scheduledStaffCount, 1);
                $estimatedMinutes = (int) ceil(
                    ($peopleAhead + $currentlyServing) / $capacity
                ) * 5;
            }

            $queue->people_ahead = $peopleAhead;
            $queue->estimated_minutes = $estimatedMinutes;
            $queue->station_label = $this->stationLabelForStaff(
                $queue->called_by_staff_id,
                $queue->counter_id
            );

            return $queue;
        });

        return response()->json([
            'data' => $queues,
        ]);
    }

    // Cancel only the student's own waiting queue
    public function cancel(Request $request, $id)
    {
        $queue = Queue::find($id);

        if (!$queue) {
            return response()->json([
                'message' => 'Queue not found.',
            ], 404);
        }

        if ((int) $queue->user_id !== (int) $request->user()->id) {
            return response()->json([
                'message' => 'You are not authorized to cancel this queue.',
            ], 403);
        }

        if ($queue->status !== 'waiting') {
            return response()->json([
                'message' => 'Only waiting queues can be cancelled.',
            ], 422);
        }

        $queue->update([
            'status' => 'cancelled',
        ]);

        return response()->json([
            'message' => 'Queue cancelled successfully.',
            'data' => $queue,
        ]);
    }

    // ==========================================
    // STAFF FUNCTIONS
    // ==========================================

    // View the shared queue for the staff member's counter.
    // Each staff member only sees their own currently-serving queue.
    public function staffQueues(Request $request)
    {
        $staff = $request->user();
        $counterId = $staff->counter_id;

        if (!$counterId) {
            return response()->json([
                'message' => 'No counter assigned to this staff account.',
            ], 403);
        }

        $staffLabel = $this->stationLabelForStaff($staff->id, $counterId);

        $queues = Queue::with('user:id,name')
            ->where('counter_id', $counterId)
            ->whereDate('created_at', today())
            ->orderBy('id', 'asc')
            ->get();

        $currentQueue = $queues->first(fn ($queue) =>
            $queue->status === 'serving' &&
            (int) $queue->called_by_staff_id === (int) $staff->id
        );

        return response()->json([
            'counter_id' => $counterId,
            'staff_id' => $staff->id,
            'staff_label' => $staffLabel,
            'is_scheduled_now' => $this->staffIsScheduledNow($staff->id),
            'current_serving' => $currentQueue,
            'serving_queues' => $queues->where('status', 'serving')->values(),
            'waiting_queues' => $queues->where('status', 'waiting')->values(),
            'completed_queues' => $queues->where('status', 'completed')->values(),
            'data' => $queues,
        ]);
    }

    // A staff member can call the next student only during their scheduled shift
    // and only when they do not already have a student being served.
    public function callNext(Request $request)
    {
        $staff = $request->user();
        $counterId = $staff->counter_id;

        if (!$counterId) {
            return response()->json([
                'message' => 'No counter assigned to this staff account.',
            ], 403);
        }

        if (!$this->staffIsScheduledNow($staff->id)) {
            return response()->json([
                'message' => 'You are not scheduled to work at this time. Please check your staff schedule.',
            ], 403);
        }

        $result = DB::transaction(function () use ($counterId, $staff) {
            // Serialise calls for a counter so two staff members cannot claim
            // the same waiting queue at the same time.
            DB::table('counters')->where('id', $counterId)->lockForUpdate()->first();

            $currentQueue = Queue::where('counter_id', $counterId)
                ->whereDate('created_at', today())
                ->where('status', 'serving')
                ->where('called_by_staff_id', $staff->id)
                ->lockForUpdate()
                ->first();

            if ($currentQueue) {
                return [
                    'error' => 'Please complete your current queue before calling another student.',
                    'status' => 422,
                ];
            }

            $nextQueue = Queue::where('counter_id', $counterId)
                ->whereDate('created_at', today())
                ->where('status', 'waiting')
                ->orderBy('id', 'asc')
                ->lockForUpdate()
                ->first();

            if (!$nextQueue) {
                return [
                    'error' => 'There are no waiting queues for this counter.',
                    'status' => 404,
                ];
            }

            $nextQueue->update([
                'status' => 'serving',
                'called_at' => now(),
                'called_by_staff_id' => $staff->id,
            ]);

            return [
                'queue' => $nextQueue->fresh(),
                'status' => 200,
            ];
        }, 3);

        if (isset($result['error'])) {
            return response()->json([
                'message' => $result['error'],
            ], $result['status']);
        }

        $staffLabel = $this->stationLabelForStaff($staff->id, $counterId);

        // Keep the existing Laravel database + Web Push notification channel.
        $result['queue']->user?->notify(
            new QueueStatusNotification(
                'Your Queue Is Being Called!',
                $this->firstName($result['queue']->user?->name ?? 'Student') .
                    ', please proceed to Counter ' . ($staffLabel ?? $counterId) .
                    '. Queue ' . $result['queue']->queue_number . ' is now being served.',
                $result['queue']->id,
                $staffLabel
            )
        );

        return response()->json([
            'message' => 'Next queue called successfully.',
            'current_queue' => $result['queue'],
            'staff_label' => $staffLabel,
        ]);
    }

    // Complete only a queue that was assigned to the authenticated staff member.
    public function completeQueue(Request $request, $id)
    {
        $staff = $request->user();
        $counterId = $staff->counter_id;

        $queue = DB::transaction(function () use ($id, $counterId, $staff) {
            $queue = Queue::where('id', $id)
                ->where('counter_id', $counterId)
                ->where('called_by_staff_id', $staff->id)
                ->whereDate('created_at', today())
                ->lockForUpdate()
                ->first();

            if (!$queue || $queue->status !== 'serving') {
                return null;
            }

            $queue->update([
                'status' => 'completed',
                'completed_at' => now(),
            ]);

            return $queue->fresh();
        });

        if (!$queue) {
            return response()->json([
                'message' => 'This queue is not currently assigned to your staff account.',
            ], 404);
        }

        // Preserve the existing completion notification and identify the station.
        $completedStation = $this->stationLabelForStaff($queue->called_by_staff_id, $queue->counter_id);
        $queue->user?->notify(
            new QueueStatusNotification(
                'Queue Completed',
                $this->firstName($queue->user?->name ?? 'Student') .
                    ', your service for queue ' . $queue->queue_number .
                    ' at Counter ' . ($completedStation ?? $counterId) .
                    ' has been completed. Thank you!',
                $queue->id,
                $completedStation
            )
        );

        return response()->json([
            'message' => 'Queue completed successfully.',
            'data' => $queue,
        ]);
    }

    private function firstName(string $fullName): string
    {
        $parts = preg_split('/\s+/', trim($fullName));
        return $parts[0] ?? 'Student';
    }

    private function stationLabelForStaff(?int $staffId, int $counterId): ?string
    {
        if (!$staffId) {
            return null;
        }

        // Use the station permanently assigned to this staff account.
        // Do not derive A/B/C from staff creation order.
        $staff = User::where('role', 'staff')
            ->where('counter_id', $counterId)
            ->where('id', $staffId)
            ->first(['id', 'station_code']);

        if (!$staff || !$staff->station_code) {
            return null;
        }

        $stationCode = strtoupper(trim((string) $staff->station_code));

        // Support either "A"/"B"/"C" or a complete value such as "2A".
        return str_starts_with($stationCode, (string) $counterId)
            ? $stationCode
            : $counterId . $stationCode;
    }

    /**
     * Check the staff member's effective schedule for the current date/time.
     * A daily override takes precedence over the recurring weekly schedule.
     */
    private function staffIsScheduledNow(int $staffId): bool
    {
        $now = Carbon::now(config('app.timezone'));
        $date = $now->toDateString();
        $time = $now->format('H:i:s');

        $shift = StaffDailyOverride::where('user_id', $staffId)
            ->whereDate('work_date', $date)
            ->first();

        if (!$shift) {
            $shift = StaffWeeklySchedule::where('user_id', $staffId)
                ->where('day_of_week', $now->dayOfWeekIso)
                ->first();
        }

        return $shift !== null
            && (bool) $shift->is_working
            && $shift->start_time !== null
            && $shift->end_time !== null
            && $shift->start_time <= $time
            && $shift->end_time > $time;
    }

    // ==========================================
    // ADMIN DASHBOARD
    // ==========================================

    // Get dashboard statistics for today
    public function adminDashboard()
    {
        $todayQueues = Queue::whereDate('created_at', today());

        $totalQueues = (clone $todayQueues)->count();

        $completedQueues = (clone $todayQueues)
            ->where('status', 'completed')
            ->count();

        $waitingQueues = (clone $todayQueues)
            ->where('status', 'waiting')
            ->count();

        $servingQueues = (clone $todayQueues)
            ->where('status', 'serving')
            ->count();

        $cancelledQueues = (clone $todayQueues)
            ->where('status', 'cancelled')
            ->count();

        $activeCounters = (clone $todayQueues)
            ->where('status', 'serving')
            ->distinct()
            ->count('counter_id');

        $totalCounters = DB::table('counters')->count();

        $totalStaff = User::where('role', 'staff')->count();

        return response()->json([
            'date' => today()->toDateString(),
            'total_queues' => $totalQueues,
            'completed_queues' => $completedQueues,
            'waiting_queues' => $waitingQueues,
            'serving_queues' => $servingQueues,
            'cancelled_queues' => $cancelledQueues,
            'active_counters' => $activeCounters,
            'total_counters' => $totalCounters,
            'total_staff' => $totalStaff,
        ]);
    }

    // ==========================================
    // ADMIN QUEUE MONITORING
    // ==========================================

    public function adminQueueMonitoring()
    {
        $counters = DB::table('counters')->get();

        $monitoring = $counters->map(function ($counter) {
            $todayQueues = Queue::where('counter_id', $counter->id)
                ->whereDate('created_at', today());

            $currentServing = (clone $todayQueues)
                ->where('status', 'serving')
                ->orderBy('called_at')
                ->get(['queue_number', 'called_by_staff_id']);

            return [
                'counter_id' => $counter->id,
                'counter_name' => 'Counter ' . $counter->id,
                'current_serving' => $currentServing->isEmpty()
                    ? null
                    : $currentServing->pluck('queue_number')->implode(', '),
                'serving_count' => $currentServing->count(),
                'waiting_queues' => (clone $todayQueues)
                    ->where('status', 'waiting')
                    ->count(),
                'completed_queues' => (clone $todayQueues)
                    ->where('status', 'completed')
                    ->count(),
                'total_queues' => (clone $todayQueues)->count(),
            ];
        });

        return response()->json([
            'date' => today()->toDateString(),
            'counters' => $monitoring,
        ]);
    }
}
