<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_weekly_schedules', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            // ISO weekday: Monday = 1, Sunday = 7
            $table->unsignedTinyInteger('day_of_week');

            $table->time('start_time');
            $table->time('end_time');

            $table->boolean('is_working')->default(true);

            $table->timestamps();

            // One regular shift per staff member per weekday
            $table->unique(
                ['user_id', 'day_of_week'],
                'weekly_schedule_user_day_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_weekly_schedules');
    }
};
