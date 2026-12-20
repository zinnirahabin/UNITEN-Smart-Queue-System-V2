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
          Schema::create('queues', function (Blueprint $table) {
        $table->id();
        $table->foreignId('counter_id')->constrained('counters')->onDelete('cascade');
        $table->string('queue_number');
        $table->string('service_type');
        $table->string('status')->default('waiting');
        $table->timestamp('called_at')->nullable();
        $table->timestamp('completed_at')->nullable();
        $table->timestamps();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('queues');
    }
};
