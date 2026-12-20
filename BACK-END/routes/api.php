<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\QueueController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\StaffScheduleController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PushSubscriptionController;


// ==========================================
// AUTHENTICATION
// ==========================================

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/staff/login', [AuthController::class, 'staffLogin']);
Route::post('/admin/login', [AuthController::class, 'adminLogin']);


// Authenticated user information
Route::get('/user', function (Request $request) {
    return response()->json([
        'user' => $request->user(),
    ]);
})->middleware('auth:sanctum');


// ==========================================
// PUBLIC QUEUE INFORMATION
// ==========================================

Route::get('/queues', [QueueController::class, 'index']);


// ==========================================
// STUDENT ROUTES
// ==========================================


Route::middleware(['auth:sanctum', 'role:student'])->group(function () {

    // Student queue routes
    Route::post('/queues', [QueueController::class, 'store']);

    Route::get('/my-queue', [QueueController::class, 'myQueue']);

    Route::patch('/queues/{id}/cancel', [QueueController::class, 'cancel']);


    // Student notification routes
    Route::get('/notifications', [NotificationController::class, 'index']);

    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);

    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);

    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);
     
    // Web Push subscription routes
Route::post('/push-subscriptions', [PushSubscriptionController::class, 'store']);

Route::delete('/push-subscriptions', [PushSubscriptionController::class, 'destroy']);

});



// ==========================================
// STAFF ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:staff'])
    ->prefix('staff')
    ->group(function () {

        Route::get('/user', function (Request $request) {
            return response()->json([
                'user' => $request->user(),
            ]);
        });

        Route::get('/queues', [QueueController::class, 'staffQueues']);

        Route::post('/queues/call-next', [QueueController::class, 'callNext']);

        Route::patch('/queues/{id}/complete', [QueueController::class, 'completeQueue']);

    });


// ==========================================
// ADMIN ROUTES
// ==========================================

Route::middleware(['auth:sanctum', 'role:admin'])
    ->prefix('admin')
    ->group(function () {

        // ----------------------------------
        // ADMIN DASHBOARD
        // ----------------------------------

        Route::get('/dashboard', [QueueController::class, 'adminDashboard']);

        // ----------------------------------
        // ADMIN QUEUE MONITORING
        // ----------------------------------

        Route::get('/queue-monitoring', [QueueController::class, 'adminQueueMonitoring']);


        // ----------------------------------
        // STAFF MANAGEMENT
        // ----------------------------------

        Route::get('/staff', [AdminController::class, 'staffIndex']);

        Route::post('/staff', [AdminController::class, 'staffStore']);

        Route::put('/staff/{id}', [AdminController::class, 'staffUpdate']);

        Route::delete('/staff/{id}', [AdminController::class, 'staffDestroy']);


        // ----------------------------------
        // WEEKLY STAFF SCHEDULING
        // ----------------------------------

        Route::get(
            '/weekly-schedules',
            [StaffScheduleController::class, 'weeklyIndex']
        );

        Route::post(
            '/weekly-schedules',
            [StaffScheduleController::class, 'weeklyStore']
        );

        Route::put(
            '/weekly-schedules/{id}',
            [StaffScheduleController::class, 'weeklyUpdate']
        );

        Route::delete(
            '/weekly-schedules/{id}',
            [StaffScheduleController::class, 'weeklyDestroy']
        );


        // ----------------------------------
        // DAILY SCHEDULE OVERRIDES
        // ----------------------------------

        Route::get(
            '/daily-overrides',
            [StaffScheduleController::class, 'dailyIndex']
        );

        Route::post(
            '/daily-overrides',
            [StaffScheduleController::class, 'dailyStore']
        );

        Route::delete(
            '/daily-overrides/{id}',
            [StaffScheduleController::class, 'dailyDestroy']
        );


        // ----------------------------------
        // STAFF AVAILABILITY
        // ----------------------------------

        Route::get(
            '/staff-availability',
            [StaffScheduleController::class, 'availability']
        );

    });
