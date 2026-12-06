<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create persistent per-member daily habit templates and link daily task logs for habit reporting.
     */
    public function up(): void
    {
        if (! Schema::hasTable('member_habits')) {
            Schema::create('member_habits', function (Blueprint $table) {
                $table->id();
                $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('title', 255);
                $table->string('category', 60)->default('discipline');
                $table->string('target_label', 100)->nullable();
                $table->boolean('is_active')->default(true);
                $table->unsignedInteger('sort_order')->default(0);
                $table->timestamps();

                $table->index(['gym_id', 'user_id', 'is_active']);
            });
        }

        if (Schema::hasTable('tasks') && ! Schema::hasColumn('tasks', 'habit_id')) {
            Schema::table('tasks', function (Blueprint $table) {
                $table->foreignId('habit_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('member_habits')
                    ->onDelete('set null');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('tasks') && Schema::hasColumn('tasks', 'habit_id')) {
            Schema::table('tasks', function (Blueprint $table) {
                $table->dropConstrainedForeignId('habit_id');
            });
        }

        Schema::dropIfExists('member_habits');
    }
};
