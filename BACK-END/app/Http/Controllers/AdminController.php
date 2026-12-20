<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AdminController extends Controller
{
    private const MAX_STAFF_PER_COUNTER = 3;
    private const STATION_CODES = ['A', 'B', 'C'];

    public function staffIndex()
    {
        $staff = User::where('role', 'staff')
            ->orderBy('counter_id')
            ->orderBy('station_code')
            ->orderBy('id')
            ->get()
            ->map(fn (User $user) => $this->staffPayload($user));

        return response()->json([
            'data' => $staff,
            'total' => $staff->count(),
        ]);
    }

    public function staffStore(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => ['required', 'string', Password::min(8)],
            'counter_id' => 'required|exists:counters,id',
            'station_code' => ['nullable', Rule::in(self::STATION_CODES)],
        ]);

        $staff = DB::transaction(function () use ($validated) {
            DB::table('counters')->where('id', $validated['counter_id'])->lockForUpdate()->first();

            $counterStaff = User::where('role', 'staff')
                ->where('counter_id', $validated['counter_id'])
                ->lockForUpdate()
                ->get();

            if ($counterStaff->count() >= self::MAX_STAFF_PER_COUNTER) {
                return null;
            }

            $stationCode = $validated['station_code'] ?? $this->firstAvailableStation(
                (int) $validated['counter_id'],
                $counterStaff->pluck('station_code')->all()
            );

            if (!$stationCode || $counterStaff->contains('station_code', $stationCode)) {
                return false;
            }

            return User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'staff',
                'counter_id' => $validated['counter_id'],
                'station_code' => $stationCode,
            ]);
        });

        if ($staff === null) {
            return response()->json(['message' => 'This counter already has the maximum of 3 staff members.'], 422);
        }

        if ($staff === false) {
            return response()->json(['message' => 'That station is already assigned, or no station is available.'], 422);
        }

        return response()->json([
            'message' => 'Staff account created successfully.',
            'data' => $this->staffPayload($staff),
        ], 201);
    }

    public function staffUpdate(Request $request, $id)
    {
        $staff = User::where('role', 'staff')->find($id);

        if (!$staff) {
            return response()->json(['message' => 'Staff account not found.'], 404);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($staff->id)],
            'password' => ['sometimes', 'required', 'string', Password::min(8)],
            'counter_id' => 'sometimes|required|exists:counters,id',
            'station_code' => ['sometimes', 'required', Rule::in(self::STATION_CODES)],
        ]);

        $newCounterId = (int) ($validated['counter_id'] ?? $staff->counter_id);
        $newStationCode = $validated['station_code'] ?? $staff->station_code;

        $updated = DB::transaction(function () use ($staff, $validated, $newCounterId, $newStationCode) {
            DB::table('counters')->where('id', $newCounterId)->lockForUpdate()->first();

            $otherStaff = User::where('role', 'staff')
                ->where('counter_id', $newCounterId)
                ->where('id', '!=', $staff->id)
                ->lockForUpdate()
                ->get();

            if ($otherStaff->count() >= self::MAX_STAFF_PER_COUNTER) {
                return 'capacity';
            }

            if ($otherStaff->contains('station_code', $newStationCode)) {
                return 'station';
            }

            $staff->update(array_merge($validated, [
                'counter_id' => $newCounterId,
                'station_code' => $newStationCode,
            ]));

            return true;
        });

        if ($updated === 'capacity') {
            return response()->json(['message' => 'This counter already has the maximum of 3 staff members.'], 422);
        }

        if ($updated === 'station') {
            return response()->json(['message' => 'That station is already assigned to another staff member at this counter.'], 422);
        }

        $staff->refresh();

        return response()->json([
            'message' => 'Staff account updated successfully.',
            'data' => $this->staffPayload($staff),
        ]);
    }

    public function staffDestroy($id)
    {
        $staff = User::where('role', 'staff')->find($id);

        if (!$staff) {
            return response()->json(['message' => 'Staff account not found.'], 404);
        }

        $staff->tokens()->delete();
        $staff->delete();

        return response()->json(['message' => 'Staff account deleted successfully.']);
    }

    private function firstAvailableStation(int $counterId, array $usedCodes): ?string
    {
        foreach (self::STATION_CODES as $code) {
            if (!in_array($code, $usedCodes, true)) {
                return $code;
            }
        }

        return null;
    }

    private function staffPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'counter_id' => (int) $user->counter_id,
            'station_code' => $user->station_code,
            'staff_label' => $user->station_label,
            'counter' => 'Counter ' . $user->counter_id,
        ];
    }
}
