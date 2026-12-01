<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('gym_applications')) {
            Schema::create('gym_applications', function (Blueprint $table) {
                $table->id();
                $table->uuid('uuid')->unique();
                $table->string('gym_name', 150);
                $table->string('slug', 60)->unique();
                $table->string('business_type', 60)->default('fitness_club');
                $table->string('owner_name', 150);
                $table->string('owner_email');
                $table->string('owner_phone', 30)->nullable();
                $table->text('address')->nullable();
                $table->string('city', 100)->nullable();
                $table->string('state', 100)->nullable();
                $table->string('country', 100)->default('India');
                $table->string('postal_code', 20)->nullable();
                $table->foreignId('saas_plan_id')->nullable()->constrained('saas_plans')->nullOnDelete();
                $table->enum('billing_cycle', ['monthly', 'quarterly', 'annual'])->default('monthly');
                $table->decimal('quoted_price', 10, 2)->default(7999.00);
                $table->string('currency', 10)->default('INR');
                $table->enum('application_status', [
                    'draft',
                    'submitted',
                    'under_review',
                    'awaiting_payment',
                    'payment_submitted',
                    'payment_verification',
                    'approved',
                    'rejected',
                    'cancelled',
                ])->default('submitted');
                $table->enum('payment_status', [
                    'unpaid',
                    'pending',
                    'submitted',
                    'verification_required',
                    'paid',
                    'failed',
                    'partially_refunded',
                    'refunded',
                ])->default('verification_required');
                $table->string('payment_method', 50)->default('bank_transfer');
                $table->string('transaction_reference', 150)->nullable();
                $table->string('proof_attachment_url', 500)->nullable();
                $table->text('admin_notes')->nullable();
                $table->text('rejection_reason')->nullable();
                $table->foreignId('verified_by_user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('created_gym_id')->nullable()->constrained('gyms')->nullOnDelete();
                $table->foreignId('created_owner_id')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('reviewed_at')->nullable();
                $table->timestamps();

                $table->index(['application_status', 'payment_status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('gym_applications');
    }
};
