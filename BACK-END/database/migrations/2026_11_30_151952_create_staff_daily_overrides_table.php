<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_daily_overrides', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->date('work_date');

            // Null times are allowed when is_working is false
            $table->time('start_time')->nullable();
            $table->time('end_time')->nullable();

            $table->boolean('is_working')->default(true);

            $table->string('notes', 500)->nullable();

            $table->timestamps();

            // One daily override per staff member per date
            $table->unique(
                ['user_id', 'work_date'],
                'daily_override_user_date_unique'
            );

            $table->index('work_date');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_daily_overrides');
    }
};
