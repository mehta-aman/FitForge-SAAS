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
            $table->index(['user_id', 'status'], 'gym_user_user_id_status_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('gym_user', function (Blueprint $table) {
            $table->dropIndex('gym_user_user_id_status_index');
        });
    }
};
