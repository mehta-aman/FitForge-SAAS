<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exercises', function (Blueprint $table) {
            if (!Schema::hasColumn('exercises', 'slug')) {
                $table->string('slug', 180)->nullable()->after('name');
            }
            if (!Schema::hasColumn('exercises', 'difficulty_level')) {
                $table->enum('difficulty_level', ['beginner', 'intermediate', 'advanced', 'elite'])
                    ->default('intermediate')
                    ->after('equipment');
            }
            if (!Schema::hasColumn('exercises', 'movement_pattern')) {
                $table->string('movement_pattern', 80)->nullable()->after('difficulty_level');
            }
            if (!Schema::hasColumn('exercises', 'secondary_muscles')) {
                $table->json('secondary_muscles')->nullable()->after('muscle_group');
            }
            if (!Schema::hasColumn('exercises', 'thumbnail_url')) {
                $table->string('thumbnail_url', 500)->nullable()->after('video_url');
            }
            if (!Schema::hasColumn('exercises', 'safety_notes')) {
                $table->text('safety_notes')->nullable()->after('instructions');
            }
            if (!Schema::hasColumn('exercises', 'is_published')) {
                $table->boolean('is_published')->default(true)->after('safety_notes');
            }
            if (!Schema::hasColumn('exercises', 'status')) {
                $table->enum('status', ['published', 'draft', 'archived'])
                    ->default('published')
                    ->after('is_published');
            }
        });
    }

    public function down(): void
    {
        Schema::table('exercises', function (Blueprint $table) {
            $cols = [
                'slug',
                'difficulty_level',
                'movement_pattern',
                'secondary_muscles',
                'thumbnail_url',
                'safety_notes',
                'is_published',
                'status',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('exercises', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
