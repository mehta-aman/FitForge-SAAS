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
        Schema::table('gym_user', function (Blueprint $table) {
            if (!Schema::hasColumn('gym_user', 'package_id')) {
                $table->foreignId('package_id')->nullable()->after('role')->constrained('packages')->nullOnDelete();
            }
            if (!Schema::hasColumn('gym_user', 'notes')) {
                $table->text('notes')->nullable()->after('package_id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('gym_user', function (Blueprint $table) {
            if (Schema::hasColumn('gym_user', 'package_id')) {
                $table->dropConstrainedForeignId('package_id');
            }
            if (Schema::hasColumn('gym_user', 'notes')) {
                $table->dropColumn('notes');
            }
        });
    }
};
