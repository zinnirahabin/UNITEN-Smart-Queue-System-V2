<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('queues', function (Blueprint $table) {
            $table->foreignId('called_by_staff_id')
                ->nullable()
                ->after('counter_id')
                ->constrained('users')
                ->nullOnDelete();

            $table->index(
                ['counter_id', 'status', 'called_by_staff_id'],
                'queues_counter_status_staff_index'
            );
        });
    }

    public function down(): void
    {
        Schema::table('queues', function (Blueprint $table) {
            $table->dropIndex('queues_counter_status_staff_index');
            $table->dropConstrainedForeignId('called_by_staff_id');
        });
    }
};
