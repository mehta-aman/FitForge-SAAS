<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Update bookings table
        Schema::table('bookings', function (Blueprint $table) {
            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE bookings MODIFY COLUMN status ENUM('active','pending','scheduled','frozen','cancelled','expired') NOT NULL DEFAULT 'pending'");
            }

            if (!Schema::hasColumn('bookings', 'notes')) {
                $table->text('notes')->nullable()->after('payment_status');
            }
        });

        // 2. Update membership_freezes table
        Schema::table('membership_freezes', function (Blueprint $table) {
            if (!Schema::hasColumn('membership_freezes', 'resumed_at')) {
                $table->timestamp('resumed_at')->nullable()->after('extended_days');
            }

            if (!Schema::hasColumn('membership_freezes', 'resumed_by_user_id')) {
                $table->foreignId('resumed_by_user_id')->nullable()->after('resumed_at')->constrained('users')->onDelete('set null');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('membership_freezes', function (Blueprint $table) {
            if (Schema::hasColumn('membership_freezes', 'resumed_by_user_id')) {
                $table->dropForeign(['resumed_by_user_id']);
                $table->dropColumn('resumed_by_user_id');
            }

            if (Schema::hasColumn('membership_freezes', 'resumed_at')) {
                $table->dropColumn('resumed_at');
            }
        });

        Schema::table('bookings', function (Blueprint $table) {
            if (Schema::hasColumn('bookings', 'notes')) {
                $table->dropColumn('notes');
            }

            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE bookings MODIFY COLUMN status ENUM('active','pending','frozen','cancelled','expired') NOT NULL DEFAULT 'pending'");
            }
        });
    }
};
