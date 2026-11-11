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
        Schema::create('gyms', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name', 100);
            $table->string('slug', 60)->unique();
            $table->string('custom_domain', 255)->nullable()->unique();
            $table->foreignId('owner_id')->constrained('users')->onDelete('restrict');
            $table->string('logo_url', 500)->nullable();
            $table->string('brand_color', 20)->default('#6366f1');
            $table->text('address')->nullable();
            $table->string('phone', 50)->nullable();
            $table->string('email', 255)->nullable();
            $table->enum('status', ['active', 'pending', 'suspended'])->default('active');
            $table->json('settings')->nullable();
            $table->timestamps();

            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('gyms');
    }
};
