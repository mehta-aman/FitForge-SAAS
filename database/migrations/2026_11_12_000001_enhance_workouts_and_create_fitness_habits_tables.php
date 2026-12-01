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
        // 1. Add day_of_week and preset columns to workouts
        Schema::table('workouts', function (Blueprint $table) {
            $table->string('day_of_week', 20)->nullable()->after('name');
            $table->boolean('is_preset')->default(false)->after('day_of_week');
            $table->string('preset_slug', 50)->nullable()->after('is_preset');

            $table->index('day_of_week');
            $table->index('is_preset');
            $table->index('preset_slug');
        });

        // 2. Create progress_logs table (Time-series metrics engine)
        Schema::create('progress_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('workout_exercise_id')->nullable()->constrained('workout_exercises')->onDelete('set null');
            $table->enum('type', ['weight', 'reps', 'calories', 'volume', 'duration'])->default('volume');
            $table->decimal('value', 10, 2);
            $table->date('log_date');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'user_id', 'log_date']);
            $table->index(['gym_id', 'type']);
        });

        // 3. Create streaks table (Habit consistency engine)
        Schema::create('streaks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->integer('current_streak')->default(0);
            $table->integer('longest_streak')->default(0);
            $table->date('last_activity_date')->nullable();
            $table->timestamps();

            $table->unique(['gym_id', 'user_id']);
        });

        // 4. Create goals table (Target milestones)
        Schema::create('goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title', 255);
            $table->string('metric_type', 50)->default('weight');
            $table->decimal('target_value', 10, 2);
            $table->decimal('current_value', 10, 2)->default(0);
            $table->date('target_date')->nullable();
            $table->boolean('is_completed')->default(false);
            $table->timestamps();

            $table->index(['gym_id', 'user_id']);
        });

        // 5. Create reminders table (Scheduled workout alerts)
        Schema::create('reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title', 255);
            $table->time('reminder_time');
            $table->json('days_of_week')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['gym_id', 'user_id']);
        });

        // 6. Create tasks table (Daily wellness checklist)
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('title', 255);
            $table->boolean('is_completed')->default(false);
            $table->date('task_date');
            $table->timestamps();

            $table->index(['gym_id', 'user_id', 'task_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('reminders');
        Schema::dropIfExists('goals');
        Schema::dropIfExists('streaks');
        Schema::dropIfExists('progress_logs');

        Schema::table('workouts', function (Blueprint $table) {
            $table->dropIndex(['day_of_week']);
            $table->dropIndex(['is_preset']);
            $table->dropIndex(['preset_slug']);
            $table->dropColumn(['day_of_week', 'is_preset', 'preset_slug']);
        });
    }
};
