<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Check waiting queues every minute and send each progress alert only once.
Schedule::command('queue:send-progress-notifications')
    ->everyMinute()
    ->withoutOverlapping();
