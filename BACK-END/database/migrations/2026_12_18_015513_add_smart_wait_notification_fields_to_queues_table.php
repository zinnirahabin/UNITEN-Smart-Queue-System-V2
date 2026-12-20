<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('queues', function (Blueprint $table) {
            // Store the original estimated waiting time.
            $table->unsignedInteger('estimated_wait_minutes')
                ->nullable();

            // Prevent repeated Almost Your Turn notifications.
            $table->timestamp('almost_turn_notified_at')
                ->nullable();

            // Prevent repeated queue delay notifications.
            $table->timestamp('delay_alert_sent_at')
                ->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('queues', function (Blueprint $table) {
            $table->dropColumn([
                'estimated_wait_minutes',
                'almost_turn_notified_at',
                'delay_alert_sent_at',
            ]);
        });
    }
};
