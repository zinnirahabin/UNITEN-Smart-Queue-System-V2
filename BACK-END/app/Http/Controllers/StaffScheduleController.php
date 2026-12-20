<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\StaffWeeklySchedule;
use App\Models\StaffDailyOverride;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;

class StaffScheduleController extends Controller
{
    // ==========================================
    // GET WEEKLY SCHEDULES
    // ==========================================

    public function weeklyIndex(Request $request)
    {
        $query = StaffWeeklySchedule::with('user:id,name,email,counter_id,station_code')
            ->whereHas('user', function ($q) {
                $q->where('role', 'staff');
            });

        if ($request->filled('counter_id')) {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('counter_id', $request->counter_id);
            });
        }

        if ($request->filled('day_of_week')) {
            $query->where('day_of_week', $request->day_of_week);
        }

        return response()->json([
            'data' => $query->orderBy('day_of_week')
                ->orderBy('start_time')
                ->get(),
        ]);
    }

    // ==========================================
    // CREATE WEEKLY SCHEDULE
    // ==========================================

    public function weeklyStore(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'day_of_week' => 'required|integer|min:1|max:7',
            'start_time' => 'required_if:is_working,true|nullable|date_format:H:i',
            'end_time' => 'required_if:is_working,true|nullable|date_format:H:i',
            'is_working' => 'sometimes|boolean',
        ]);

        $user = User::where('id', $validated['user_id'])
            ->where('role', 'staff')
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'Selected user is not a staff member.',
            ], 422);
        }

        $isWorking = $validated['is_working'] ?? true;

        if ($isWorking) {
            $this->validateShiftTimes(
                $validated['start_time'],
                $validated['end_time']
            );
        }

        $schedule = DB::transaction(function () use (
            $validated,
            $isWorking
        ) {
            $existing = StaffWeeklySchedule::where(
                'user_id',
                $validated['user_id']
            )->where(
                'day_of_week',
                $validated['day_of_week']
            )->lockForUpdate()->first();

            if ($existing) {
                throw ValidationException::withMessages([
                    'schedule' => [
                        'A weekly schedule already exists for this staff member on that day. Please edit the existing schedule instead.',
                    ],
                ]);
            }

            if ($isWorking) {
                $this->checkWeeklyOverlap(
                    $validated['user_id'],
                    $validated['day_of_week'],
                    $validated['start_time'],
                    $validated['end_time']
                );
            }

            return StaffWeeklySchedule::create([
                'user_id' => $validated['user_id'],
                'day_of_week' => $validated['day_of_week'],
                'start_time' => $isWorking
                    ? $validated['start_time']
                    : null,
                'end_time' => $isWorking
                    ? $validated['end_time']
                    : null,
                'is_working' => $isWorking,
            ]);
        });

        return response()->json([
            'message' => 'Weekly schedule created successfully.',
            'data' => $schedule->load('user'),
        ], 201);
    }

    // ==========================================
    // UPDATE WEEKLY SCHEDULE
    // ==========================================

    public function weeklyUpdate(Request $request, $id)
    {
        $schedule = StaffWeeklySchedule::find($id);

        if (!$schedule) {
            return response()->json([
                'message' => 'Weekly schedule not found.',
            ], 404);
        }

        $validated = $request->validate([
            'day_of_week' => 'sometimes|required|integer|min:1|max:7',
            'start_time' => 'sometimes|nullable|date_format:H:i',
            'end_time' => 'sometimes|nullable|date_format:H:i',
            'is_working' => 'sometimes|boolean',
        ]);

        $day = $validated['day_of_week'] ?? $schedule->day_of_week;
        $start = $validated['start_time'] ?? $schedule->start_time;
        $end = $validated['end_time'] ?? $schedule->end_time;
        $isWorking = $validated['is_working'] ?? $schedule->is_working;

        if ($isWorking) {
            if (!$start || !$end) {
                throw ValidationException::withMessages([
                    'start_time' => ['Start time and end time are required.'],
                ]);
            }

            $this->validateShiftTimes($start, $end);

            $this->checkWeeklyOverlap(
                $schedule->user_id,
                $day,
                $start,
                $end,
                $schedule->id
            );
        }

        $schedule->update([
            'day_of_week' => $day,
            'start_time' => $isWorking ? $start : null,
            'end_time' => $isWorking ? $end : null,
            'is_working' => $isWorking,
        ]);

        return response()->json([
            'message' => 'Weekly schedule updated successfully.',
            'data' => $schedule->fresh()->load('user'),
        ]);
    }

    // ==========================================
    // DELETE WEEKLY SCHEDULE
    // ==========================================

    public function weeklyDestroy($id)
    {
        $schedule = StaffWeeklySchedule::find($id);

        if (!$schedule) {
            return response()->json([
                'message' => 'Weekly schedule not found.',
            ], 404);
        }

        $schedule->delete();

        return response()->json([
            'message' => 'Weekly schedule deleted successfully.',
        ]);
    }

    // ==========================================
    // GET DAILY OVERRIDES
    // ==========================================

    public function dailyIndex(Request $request)
    {
        $request->validate([
            'date' => 'nullable|date',
            'counter_id' => 'nullable|integer|exists:counters,id',
        ]);

        $query = StaffDailyOverride::with(
            'user:id,name,email,counter_id'
        );

        if ($request->filled('date')) {
            $query->whereDate('work_date', $request->date);
        }

        if ($request->filled('counter_id')) {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('counter_id', $request->counter_id);
            });
        }

        return response()->json([
            'data' => $query->orderBy('work_date')
                ->orderBy('start_time')
                ->get(),
        ]);
    }

    // ==========================================
    // CREATE OR UPDATE DAILY OVERRIDE
    // ==========================================

    public function dailyStore(Request $request)
    {
        $validated = $request->validate([
            'user_id' => 'required|exists:users,id',
            'work_date' => 'required|date',
            'start_time' => 'nullable|date_format:H:i',
            'end_time' => 'nullable|date_format:H:i',
            'is_working' => 'sometimes|boolean',
            'notes' => 'nullable|string|max:500',
        ]);

        $user = User::where('id', $validated['user_id'])
            ->where('role', 'staff')
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'Selected user is not a staff member.',
            ], 422);
        }

        $isWorking = $validated['is_working'] ?? true;

        if ($isWorking) {
            if (
                empty($validated['start_time']) ||
                empty($validated['end_time'])
            ) {
                throw ValidationException::withMessages([
                    'start_time' => [
                        'Start time and end time are required when staff is working.',
                    ],
                ]);
            }

            $this->validateShiftTimes(
                $validated['start_time'],
                $validated['end_time']
            );
        }

        $override = DB::transaction(function () use (
            $validated,
            $isWorking
        ) {
            $existing = StaffDailyOverride::where(
                'user_id',
                $validated['user_id']
            )->whereDate(
                'work_date',
                $validated['work_date']
            )->lockForUpdate()->first();

            if ($isWorking) {
                $this->checkDailyOverlap(
                    $validated['user_id'],
                    $validated['work_date'],
                    $validated['start_time'],
                    $validated['end_time'],
                    $existing?->id
                );
            }

            $values = [
                'start_time' => $isWorking
                    ? $validated['start_time']
                    : null,
                'end_time' => $isWorking
                    ? $validated['end_time']
                    : null,
                'is_working' => $isWorking,
                'notes' => $validated['notes'] ?? null,
            ];

            if ($existing) {
                $existing->update($values);
                return $existing->fresh();
            }

            return StaffDailyOverride::create([
                'user_id' => $validated['user_id'],
                'work_date' => $validated['work_date'],
                ...$values,
            ]);
        });

        return response()->json([
            'message' => 'Daily schedule override saved successfully.',
            'data' => $override->load('user'),
        ]);
    }

    // ==========================================
    // DELETE DAILY OVERRIDE
    // ==========================================

    public function dailyDestroy($id)
    {
        $override = StaffDailyOverride::find($id);

        if (!$override) {
            return response()->json([
                'message' => 'Daily override not found.',
            ], 404);
        }

        $override->delete();

        return response()->json([
            'message' => 'Daily override deleted successfully.',
        ]);
    }

    // ==========================================
    // GET COUNTER STAFF AVAILABILITY
    // ==========================================

    public function availability(Request $request)
    {
        $validated = $request->validate([
            'date' => 'nullable|date',
            'time' => 'nullable|date_format:H:i',
        ]);

        $date = isset($validated['date'])
            ? Carbon::parse($validated['date'])
            : Carbon::today();

        $time = $validated['time']
            ?? Carbon::now()->format('H:i');

        $dayOfWeek = $date->dayOfWeekIso;

        $staffMembers = User::where('role', 'staff')
            ->whereNotNull('counter_id')
            ->orderBy('counter_id')
            ->orderBy('id')
            ->get();

        $result = [];

        foreach (range(1, 5) as $counterId) {
            $counterStaff = $staffMembers->where(
                'counter_id',
                $counterId
            );

            $availableStaff = [];

            foreach ($counterStaff as $member) {
                $override = StaffDailyOverride::where(
                    'user_id',
                    $member->id
                )->whereDate(
                    'work_date',
                    $date->toDateString()
                )->first();

                if ($override) {
                    $shift = $override;
                } else {
                    $shift = StaffWeeklySchedule::where(
                        'user_id',
                        $member->id
                    )->where(
                        'day_of_week',
                        $dayOfWeek
                    )->first();
                }

                if (
                    $shift &&
                    $shift->is_working &&
                    $shift->start_time <= $time &&
                    $shift->end_time > $time
                ) {
                    $availableStaff[] = [
                        'id' => $member->id,
                        'name' => $member->name,
                        'email' => $member->email,
                        'start_time' => $shift->start_time,
                        'end_time' => $shift->end_time,
                    ];
                }
            }

            $result[] = [
                'counter_id' => $counterId,
                'counter' => 'Counter ' . $counterId,
                'available_staff' => count($availableStaff),
                'maximum_staff' => 3,
                'staff' => $availableStaff,
            ];
        }

        return response()->json([
            'date' => $date->toDateString(),
            'time' => $time,
            'counters' => $result,
        ]);
    }

    // ==========================================
    // VALIDATE SHIFT TIMES
    // ==========================================

    private function validateShiftTimes($start, $end)
    {
        if ($start >= $end) {
            throw ValidationException::withMessages([
                'end_time' => [
                    'End time must be later than start time.',
                ],
            ]);
        }
    }

    // ==========================================
    // CHECK WEEKLY SHIFT OVERLAP
    // ==========================================

    private function checkWeeklyOverlap(
        $userId,
        $day,
        $start,
        $end,
        $ignoreId = null
    ) {
        $query = StaffWeeklySchedule::where('user_id', $userId)
            ->where('day_of_week', $day)
            ->where('is_working', true)
            ->where('start_time', '<', $end)
            ->where('end_time', '>', $start);

        if ($ignoreId) {
            $query->where('id', '!=', $ignoreId);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'start_time' => [
                    'This shift overlaps another weekly schedule.',
                ],
            ]);
        }
    }

    // ==========================================
    // CHECK DAILY SHIFT OVERLAP
    // ==========================================

    private function checkDailyOverlap(
        $userId,
        $date,
        $start,
        $end,
        $ignoreId = null
    ) {
        $query = StaffDailyOverride::where('user_id', $userId)
            ->whereDate('work_date', $date)
            ->where('is_working', true)
            ->where('start_time', '<', $end)
            ->where('end_time', '>', $start);

        if ($ignoreId) {
            $query->where('id', '!=', $ignoreId);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'start_time' => [
                    'This shift overlaps another daily schedule.',
                ],
            ]);
        }
    }
}
