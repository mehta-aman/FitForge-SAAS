<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Add SaaS and Kiosk fields to gyms table
        Schema::table('gyms', function (Blueprint $table) {
            $table->string('qr_token', 100)->nullable()->unique()->after('status');
            $table->string('currency_symbol', 10)->default('₹')->after('brand_color');
            $table->enum('min_initial_payment_type', ['percentage', 'fixed'])->default('percentage')->after('currency_symbol');
            $table->decimal('min_initial_payment_val', 10, 2)->default(50.00)->after('min_initial_payment_type');
        });

        // 2. Add tenant association and biometrics fields to users table
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('gym_id')->nullable()->after('id')->constrained('gyms')->onDelete('cascade');
            $table->enum('approval_status', ['pending', 'approved', 'rejected'])->default('approved')->after('status');
            $table->string('gender', 20)->nullable()->after('phone');
            $table->date('birthdate')->nullable()->after('gender');

            $table->index(['gym_id', 'status']);
        });

        // 3. Populate existing gyms with unique qr_token and currency_symbol
        $gyms = DB::table('gyms')->get();
        foreach ($gyms as $gym) {
            $token = 'GYM-QR-' . strtoupper(Str::slug($gym->slug ?? 'default')) . '-' . strtoupper(Str::random(6));
            $currency = '₹';
            if (!empty($gym->settings)) {
                $decoded = json_decode($gym->settings, true);
                if (!empty($decoded['currency_symbol'])) {
                    $currency = $decoded['currency_symbol'];
                }
            }

            DB::table('gyms')->where('id', $gym->id)->update([
                'qr_token' => $token,
                'currency_symbol' => $currency,
            ]);
        }

        // 4. Backfill existing users with gym_id from gym_user pivot or gym ownership
        $gymUserRecords = DB::table('gym_user')->get();
        foreach ($gymUserRecords as $record) {
            DB::table('users')->where('id', $record->user_id)->whereNull('gym_id')->update([
                'gym_id' => $record->gym_id,
            ]);
        }

        // Also assign gym owners their owned gym id if still null
        foreach ($gyms as $gym) {
            if ($gym->owner_id) {
                DB::table('users')->where('id', $gym->owner_id)->whereNull('gym_id')->update([
                    'gym_id' => $gym->id,
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['gym_id']);
            $table->dropIndex(['gym_id', 'status']);
            $table->dropColumn(['gym_id', 'approval_status', 'gender', 'birthdate']);
        });

        Schema::table('gyms', function (Blueprint $table) {
            $table->dropColumn(['qr_token', 'currency_symbol', 'min_initial_payment_type', 'min_initial_payment_val']);
        });
    }
};
