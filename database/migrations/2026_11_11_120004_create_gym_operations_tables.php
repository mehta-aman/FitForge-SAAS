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
        // 1. Categories (Membership package and workout categories)
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->string('category_name', 100);
            $table->enum('type', ['package', 'workout'])->default('package');
            $table->timestamps();

            $table->index('gym_id');
        });

        // 2. Packages (Membership plans from tblpackage / tbladdpackage)
        Schema::create('packages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('category_id')->nullable()->constrained('categories')->onDelete('set null');
            $table->string('package_name', 150);
            $table->string('package_type', 50)->default('standard'); // monthly, quarterly, annual, session-based
            $table->integer('duration_days')->default(30);
            $table->decimal('price', 10, 2);
            $table->text('description')->nullable();
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->timestamps();

            $table->index(['gym_id', 'status']);
        });

        // 3. Bookings / Memberships (from tblbooking / tbl_memberships)
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('package_id')->constrained('packages')->onDelete('restrict');
            $table->string('booking_number', 50)->unique();
            $table->enum('status', ['active', 'pending', 'scheduled', 'frozen', 'cancelled', 'expired'])->default('pending');
            $table->date('start_date');
            $table->date('expire_date');
            $table->decimal('total_amount', 10, 2);
            $table->decimal('paid_amount', 10, 2)->default(0.00);
            $table->decimal('balance_due', 10, 2)->default(0.00);
            $table->enum('payment_status', ['full', 'partial', 'unpaid'])->default('unpaid');
            $table->timestamps();

            $table->index(['gym_id', 'status']);
            $table->index(['gym_id', 'user_id']);
        });

        // 4. Payments (from tblpayment)
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('booking_id')->constrained('bookings')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('receipt_no', 50)->unique();
            $table->decimal('amount', 10, 2);
            $table->enum('payment_method', ['Cash', 'Card', 'UPI', 'Bank Transfer', 'Online'])->default('Cash');
            $table->timestamp('payment_date')->useCurrent();
            $table->text('note')->nullable();
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();

            $table->index(['gym_id', 'booking_id']);
            $table->index(['gym_id', 'payment_date']);
        });

        // 5. Membership Freezes (from tbl_membership_freezes)
        Schema::create('membership_freezes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('booking_id')->constrained('bookings')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->date('start_date');
            $table->date('end_date');
            $table->text('reason')->nullable();
            $table->enum('status', ['active', 'completed', 'cancelled'])->default('active');
            $table->integer('extended_days')->default(0);
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();

            $table->index(['gym_id', 'status']);
        });

        // 6. Refund Requests (from tbl_refund_requests)
        Schema::create('refund_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('booking_id')->constrained('bookings')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->decimal('requested_amount', 10, 2);
            $table->decimal('refundable_balance', 10, 2)->default(0.00);
            $table->text('reason');
            $table->foreignId('requested_by_user_id')->constrained('users')->onDelete('restrict');
            $table->foreignId('assigned_to_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->enum('status', ['pending', 'approved', 'rejected', 'processed'])->default('pending');
            $table->text('review_note')->nullable();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
        });

        // 7. Attendances (from tbl_attendance / attendances)
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->timestamp('check_in_time')->useCurrent();
            $table->timestamp('check_out_time')->nullable();
            $table->enum('method', ['qr_scan', 'kiosk', 'manual'])->default('qr_scan');
            $table->enum('status', ['active_on_floor', 'completed'])->default('active_on_floor');
            $table->timestamps();

            $table->index(['gym_id', 'check_in_time']);
            $table->index(['gym_id', 'status']);
        });

        // 8. Lost and Found (from tbl_lost_found)
        Schema::create('lost_and_found', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->string('item_name', 150);
            $table->string('category', 50)->default('general');
            $table->text('description')->nullable();
            $table->string('location_found', 150)->nullable();
            $table->date('found_date');
            $table->enum('status', ['found', 'claimed', 'disposed'])->default('found');
            $table->foreignId('reported_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('claimed_by_name', 150)->nullable();
            $table->timestamp('claimed_at')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lost_and_found');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('refund_requests');
        Schema::dropIfExists('membership_freezes');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('bookings');
        Schema::dropIfExists('packages');
        Schema::dropIfExists('categories');
    }
};
