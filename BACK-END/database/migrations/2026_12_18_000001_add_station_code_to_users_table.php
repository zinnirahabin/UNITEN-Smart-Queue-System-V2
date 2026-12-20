<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('station_code', 1)->nullable()->after('counter_id');
            $table->unique(['counter_id', 'station_code'], 'users_counter_station_unique');
        });

        // Preserve the station labels users already see today by assigning
        // A/B/C to existing staff in their current ID order within each counter.
        $counterIds = DB::table('users')
            ->where('role', 'staff')
            ->whereNotNull('counter_id')
            ->distinct()
            ->pluck('counter_id');

        foreach ($counterIds as $counterId) {
            $staffIds = DB::table('users')
                ->where('role', 'staff')
                ->where('counter_id', $counterId)
                ->orderBy('id')
                ->pluck('id');

            foreach ($staffIds as $index => $staffId) {
                if ($index >= 3) {
                    break;
                }

                DB::table('users')
                    ->where('id', $staffId)
                    ->update(['station_code' => chr(65 + $index)]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique('users_counter_station_unique');
            $table->dropColumn('station_code');
        });
    }
};
