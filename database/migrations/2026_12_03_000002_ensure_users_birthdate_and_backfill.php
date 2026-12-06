<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ensure users.birthdate exists and stays synchronized with member_profiles.date_of_birth.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'birthdate')) {
            Schema::table('users', function (Blueprint $table) {
                $table->date('birthdate')->nullable()->after('gender');
            });
        }

        // Backfill missing users.birthdate from member_profiles.date_of_birth
        if (Schema::hasTable('member_profiles')) {
            DB::table('member_profiles')
                ->whereNotNull('date_of_birth')
                ->orderBy('id')
                ->chunkById(200, function ($profiles) {
                    foreach ($profiles as $profile) {
                        DB::table('users')
                            ->where('id', $profile->user_id)
                            ->whereNull('birthdate')
                            ->update(['birthdate' => $profile->date_of_birth]);
                    }
                });

            // Backfill missing member_profiles.date_of_birth from users.birthdate
            DB::table('users')
                ->whereNotNull('birthdate')
                ->orderBy('id')
                ->chunkById(200, function ($users) {
                    foreach ($users as $user) {
                        DB::table('member_profiles')
                            ->where('user_id', $user->id)
                            ->whereNull('date_of_birth')
                            ->update(['date_of_birth' => $user->birthdate]);
                    }
                });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Data backfill & schema guard are intentionally non-destructive on rollback
    }
};
