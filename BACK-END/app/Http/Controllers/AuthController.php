<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    // ==========================================
    // STUDENT REGISTRATION
    // ==========================================

    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'student_id' => 'required|string|max:50|unique:users,student_id',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'student_id' => $validated['student_id'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => 'student',
        ]);

        $token = $user->createToken('student-auth')->plainTextToken;

        return response()->json([
            'message' => 'Account registered successfully.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'student_id' => $user->student_id,
                'email' => $user->email,
                'role' => $user->role,
                'counter_id' => $user->counter_id,
            ],
            'token' => $token,
        ], 201);
    }

    // ==========================================
    // STUDENT LOGIN
    // ==========================================

    public function login(Request $request)
    {
        $validated = $request->validate([
            'student_id' => 'required|string',
            'password' => 'required|string',
        ]);

        $user = User::where(
            'student_id',
            $validated['student_id']
        )->first();

        if (
            !$user ||
            !Hash::check($validated['password'], $user->password) ||
            $user->role !== 'student'
        ) {
            return response()->json([
                'message' => 'Invalid Student ID or password.',
            ], 401);
        }

        $token = $user->createToken('student-auth')->plainTextToken;

        return response()->json([
            'message' => 'Student login successful.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'student_id' => $user->student_id,
                'email' => $user->email,
                'role' => $user->role,
                'counter_id' => $user->counter_id,
            ],
            'token' => $token,
        ]);
    }

    // ==========================================
    // STAFF LOGIN
    // ==========================================

    public function staffLogin(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where(
            'email',
            $validated['email']
        )->first();

        if (
            !$user ||
            !Hash::check($validated['password'], $user->password) ||
            $user->role !== 'staff'
        ) {
            return response()->json([
                'message' => 'Invalid staff email or password.',
            ], 401);
        }

        if (!$user->counter_id) {
            return response()->json([
                'message' => 'No counter has been assigned to this staff account.',
            ], 403);
        }

        $token = $user->createToken('staff-auth')->plainTextToken;

        return response()->json([
            'message' => 'Staff login successful.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'counter_id' => $user->counter_id,
            ],
            'token' => $token,
        ]);
    }

    // ==========================================
    // ADMIN LOGIN
    // ==========================================

    public function adminLogin(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where(
            'email',
            $validated['email']
        )->first();

        if (
            !$user ||
            !Hash::check($validated['password'], $user->password) ||
            $user->role !== 'admin'
        ) {
            return response()->json([
                'message' => 'Invalid admin email or password.',
            ], 401);
        }

        $token = $user->createToken('admin-auth')->plainTextToken;

        return response()->json([
            'message' => 'Admin login successful.',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'token' => $token,
        ]);
    }
}
