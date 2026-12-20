
<?php

use Illuminate\Support\Facades\Route;
use App\Models\Counter;
use App\Http\Controllers\QueueController;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/test-queue', function () {
    $counters = Counter::all();

    return view('queue-test', compact('counters'));
});

Route::post('/test-queue', [QueueController::class, 'store']);
