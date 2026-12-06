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
        Schema::create('kiosk_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('attendance_id')->nullable()->constrained('attendances')->nullOnDelete();
            $table->string('action', 40); // checked_in, checked_out, already_checked_in, error
            $table->string('method', 30)->default('gym_qr_scan');
            $table->string('member_name')->nullable();
            $table->string('member_code', 60)->nullable();
            $table->string('plan_name')->nullable();
            $table->text('message')->nullable();
            $table->boolean('has_dues')->default(false);
            $table->decimal('dues_amount', 10, 2)->default(0);
            $table->unsignedInteger('monthly_visits')->default(0);
            $table->unsignedInteger('streak')->default(0);
            $table->unsignedInteger('duration_minutes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kiosk_events');
    }
};
