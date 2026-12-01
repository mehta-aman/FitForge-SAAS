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
        // 1. Master Workout Splits Table (Multi-tenant with strict gym_id)
        Schema::create('workout_splits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('creator_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('name', 150);
            $table->string('slug', 80);
            $table->string('tagline', 255)->nullable();
            $table->text('description')->nullable();
            $table->string('difficulty', 50)->default('Intermediate');
            $table->string('frequency', 100)->default('5 Training Days • 2 Rest Days');
            $table->boolean('is_facility_preset')->default(true);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_featured')->default(false);
            $table->string('created_by_name', 150)->nullable();
            $table->string('created_by_role', 50)->nullable();
            $table->timestamps();

            $table->index('gym_id');
            $table->index('slug');
            $table->index(['gym_id', 'slug']);
            $table->index(['gym_id', 'is_facility_preset']);
        });

        // 2. Workout Split Days Table (7 Days: Monday - Sunday per Split)
        Schema::create('workout_split_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_split_id')->constrained('workout_splits')->onDelete('cascade');
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->string('day_name', 20); // 'Monday', 'Tuesday', ...
            $table->unsignedTinyInteger('day_index')->default(0); // 0 = Mon, 6 = Sun
            $table->boolean('is_rest')->default(false);
            $table->string('title', 150);
            $table->string('target_muscles', 255)->nullable();
            $table->string('duration', 50)->default('60 mins');
            $table->string('intensity', 50)->default('High');
            $table->text('cues')->nullable();
            $table->json('exercises')->nullable();
            $table->timestamps();

            $table->index('workout_split_id');
            $table->index('gym_id');
            $table->index(['workout_split_id', 'day_index']);
        });

        // 3. Add active_split_slug and active_split_id to member_profiles
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->foreignId('active_split_id')->nullable()->after('qr_checkin_token')->constrained('workout_splits')->onDelete('set null');
            $table->string('active_split_slug', 80)->nullable()->after('active_split_id');
            $table->index('active_split_slug');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('member_profiles', function (Blueprint $table) {
            $table->dropForeign(['active_split_id']);
            $table->dropIndex(['active_split_slug']);
            $table->dropColumn(['active_split_id', 'active_split_slug']);
        });

        Schema::dropIfExists('workout_split_days');
        Schema::dropIfExists('workout_splits');
    }
};
