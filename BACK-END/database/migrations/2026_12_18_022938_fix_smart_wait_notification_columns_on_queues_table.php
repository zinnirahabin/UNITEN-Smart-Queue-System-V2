<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('queues', 'estimated_wait_minutes')) {
            Schema::table('queues', function (Blueprint $table) {
                $table->unsignedInteger('estimated_wait_minutes')->nullable();
            });
        }

        if (!Schema::hasColumn('queues', 'almost_turn_notified_at')) {
            Schema::table('queues', function (Blueprint $table) {
                $table->timestamp('almost_turn_notified_at')->nullable();
            });
        }

        if (!Schema::hasColumn('queues', 'delay_alert_sent_at')) {
            Schema::table('queues', function (Blueprint $table) {
                $table->timestamp('delay_alert_sent_at')->nullable();
            });
        }
    }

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
