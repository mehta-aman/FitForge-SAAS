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
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->string('first_name', 100)->nullable()->after('member_code');
            $table->string('last_name', 100)->nullable()->after('first_name');
            $table->string('activity_level', 100)->nullable()->after('fitness_goals');
            $table->string('unit_preference', 50)->default('metric')->after('activity_level');
            $table->string('target_weight', 30)->nullable()->after('weight');
            $table->date('target_date')->nullable()->after('target_weight');
            $table->string('city', 100)->nullable()->after('target_date');
            $table->string('state', 100)->nullable()->after('city');
            $table->text('address')->nullable()->after('state');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'first_name',
                'last_name',
                'activity_level',
                'unit_preference',
                'target_weight',
                'target_date',
                'city',
                'state',
                'address',
            ]);
        });
    }
};
