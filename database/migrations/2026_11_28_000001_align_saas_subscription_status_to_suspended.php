<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Aligns any legacy 'paused' SaaS subscription records to canonical 'suspended'.
     */
    public function up(): void
    {
        if (Schema::hasTable('saas_subscriptions')) {
            DB::table('saas_subscriptions')
                ->where('status', 'paused')
                ->update(['status' => 'suspended']);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('saas_subscriptions')) {
            DB::table('saas_subscriptions')
                ->where('status', 'suspended')
                ->update(['status' => 'paused']);
        }
    }
};
