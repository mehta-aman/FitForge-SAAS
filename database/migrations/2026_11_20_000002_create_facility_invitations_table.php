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
        Schema::create('facility_invitations', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');

            // Inviter attribution: set null on user deletion to preserve audit history
            $table->foreignId('invited_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('inviter_name_snapshot', 255)->nullable();
            $table->string('inviter_email_snapshot', 255)->nullable();

            $table->string('email', 255); // Persisted normalized canonical value
            $table->string('role', 50); // Canonical: 'manager', 'trainer', 'floor_staff'
            $table->string('token_hash', 64)->unique(); // SHA-256 hash of 256-bit token
            $table->enum('status', ['pending', 'accepted', 'expired', 'revoked', 'rejected'])->default('pending');
            $table->timestamp('expires_at');

            // Acceptance tracking
            $table->timestamp('accepted_at')->nullable();
            $table->foreignId('accepted_by_user_id')->nullable()->constrained('users')->onDelete('set null');

            // Revocation tracking
            $table->timestamp('revoked_at')->nullable();
            $table->foreignId('revoked_by_user_id')->nullable()->constrained('users')->onDelete('set null');

            // Rejection tracking
            $table->timestamp('rejected_at')->nullable();

            // Metadata: designation, job_title, specialization, commission notes
            $table->json('metadata')->nullable();
            $table->timestamps();

            // Generated column for database-level pending uniqueness
            // Operates on the persisted canonical email value
            $table->string('pending_email', 255)
                ->nullable()
                ->storedAs("CASE WHEN status = 'pending' THEN LOWER(TRIM(email)) ELSE NULL END");

            // Constraints & Indexes
            $table->unique(['gym_id', 'pending_email'], 'facility_invitations_gym_pending_email_unique');
            $table->index(['gym_id', 'status'], 'facility_invitations_gym_status_index');
            $table->index(['email', 'status'], 'facility_invitations_email_status_index');
            $table->index('expires_at', 'facility_invitations_expires_at_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('facility_invitations');
    }
};
