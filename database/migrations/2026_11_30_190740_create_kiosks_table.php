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
        Schema::create('kiosks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->cascadeOnDelete();
            $table->string('name')->default('Front Desk Station #1');
            $table->string('station_code')->unique();
            $table->string('kiosk_key', 64)->unique();
            $table->string('status', 30)->default('active'); // active, inactive, maintenance
            $table->boolean('sound_enabled')->default(true);
            $table->boolean('camera_scanner_enabled')->default(true);
            $table->boolean('keypad_enabled')->default(true);
            $table->integer('auto_checkout_hours')->default(2);
            $table->integer('anti_double_tap_seconds')->default(30);
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->timestamp('last_checkin_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('device_info')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kiosks');
    }
};
