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
        Schema::table('gyms', function (Blueprint $table) {
            $table->string('city', 100)->nullable()->after('address');
            $table->string('state', 100)->nullable()->after('city');
            $table->string('postal_code', 20)->nullable()->after('state');
            $table->text('description')->nullable()->after('postal_code');
            $table->string('website', 255)->nullable()->after('description');
            $table->json('social_links')->nullable()->after('website');

            $table->string('secondary_logo_url', 500)->nullable()->after('logo_url');
            $table->string('favicon_url', 500)->nullable()->after('secondary_logo_url');

            $table->string('timezone', 64)->default('Asia/Kolkata')->after('brand_color');
            $table->string('currency', 10)->default('INR')->after('currency_symbol');

            $table->string('opening_time', 10)->default('06:00')->after('timezone');
            $table->string('closing_time', 10)->default('22:00')->after('opening_time');
            $table->json('operating_days')->nullable()->after('closing_time');

            $table->string('weight_unit', 10)->default('kg')->after('operating_days');
            $table->string('height_unit', 10)->default('cm')->after('weight_unit');

            $table->boolean('require_member_approval')->default(false)->after('height_unit');
            $table->boolean('allow_online_registration')->default(true)->after('require_member_approval');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('gyms', function (Blueprint $table) {
            $table->dropColumn([
                'city',
                'state',
                'postal_code',
                'description',
                'website',
                'social_links',
                'secondary_logo_url',
                'favicon_url',
                'timezone',
                'currency',
                'opening_time',
                'closing_time',
                'operating_days',
                'weight_unit',
                'height_unit',
                'require_member_approval',
                'allow_online_registration',
            ]);
        });
    }
};
