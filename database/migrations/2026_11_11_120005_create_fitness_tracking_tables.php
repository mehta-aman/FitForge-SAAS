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
        // 1. Exercises
        Schema::create('exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->nullable()->constrained('gyms')->onDelete('cascade');
            $table->string('name', 150);
            $table->string('category', 100)->nullable();
            $table->string('muscle_group', 100);
            $table->string('equipment', 100)->nullable();
            $table->text('instructions')->nullable();
            $table->string('video_url', 500)->nullable();
            $table->timestamps();

            $table->index('muscle_group');
        });

        // 2. Workouts
        Schema::create('workouts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade'); // Nullable for gym presets
            $table->foreignId('creator_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('name', 150);
            $table->enum('difficulty', ['beginner', 'intermediate', 'advanced'])->default('intermediate');
            $table->string('goal', 100)->nullable();
            $table->string('target_muscle', 100)->nullable();
            $table->integer('duration_minutes')->default(45);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('gym_id');
        });

        // 3. Workout Exercises (Pivot)
        Schema::create('workout_exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_id')->constrained('workouts')->onDelete('cascade');
            $table->foreignId('exercise_id')->constrained('exercises')->onDelete('cascade');
            $table->integer('sets')->default(3);
            $table->integer('reps')->default(10);
            $table->integer('rest_seconds')->default(60);
            $table->integer('order')->default(1);
            $table->timestamps();

            $table->index('workout_id');
        });

        // 4. Measurements (from tbl_member_measurements / measurements)
        Schema::create('measurements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->decimal('weight_kg', 5, 2)->nullable();
            $table->decimal('height_cm', 5, 2)->nullable();
            $table->decimal('body_fat_percentage', 5, 2)->nullable();
            $table->decimal('chest_cm', 5, 2)->nullable();
            $table->decimal('waist_cm', 5, 2)->nullable();
            $table->decimal('hips_cm', 5, 2)->nullable();
            $table->decimal('arms_cm', 5, 2)->nullable();
            $table->decimal('thighs_cm', 5, 2)->nullable();
            $table->date('recorded_date');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'user_id']);
            $table->index(['gym_id', 'recorded_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('measurements');
        Schema::dropIfExists('workout_exercises');
        Schema::dropIfExists('workouts');
        Schema::dropIfExists('exercises');
    }
};
