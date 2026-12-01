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
        // 1. SaaS Plans Table
        Schema::create('saas_plans', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('code', 50)->unique();
            $table->text('description')->nullable();
            $table->decimal('price_monthly', 10, 2);
            $table->decimal('price_quarterly', 10, 2)->nullable();
            $table->decimal('price_yearly', 10, 2)->nullable();
            $table->decimal('setup_fee', 10, 2)->default(0.00);
            $table->integer('trial_days')->default(14);
            $table->string('currency', 10)->default('INR');
            $table->integer('max_members')->default(250); // -1 or null for unlimited
            $table->integer('max_staff')->default(10);
            $table->integer('max_branches')->default(1);
            $table->integer('storage_limit_mb')->default(5120);
            $table->boolean('has_ai_coach')->default(false);
            $table->boolean('has_custom_domain')->default(false);
            $table->boolean('has_webrtc_kiosk')->default(true);
            $table->boolean('has_api_access')->default(false);
            $table->json('features_json')->nullable();
            $table->string('status', 30)->default('active'); // active, archived
            $table->integer('sort_order')->default(0);
            $table->timestamps();

            $table->index(['code', 'status']);
        });

        // 2. SaaS Subscriptions Table
        Schema::create('saas_subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('saas_plan_id')->constrained('saas_plans')->onDelete('restrict');
            $table->string('subscription_code', 80)->unique();
            $table->string('billing_interval', 20)->default('monthly'); // monthly, quarterly, yearly
            $table->string('status', 30)->default('active'); // trialing, active, past_due, paused, cancelled
            $table->date('starts_at');
            $table->date('current_period_starts_at');
            $table->date('current_period_ends_at');
            $table->date('trial_ends_at')->nullable();
            $table->date('grace_period_ends_at')->nullable();
            $table->decimal('custom_monthly_price', 10, 2)->nullable();
            $table->foreignId('assigned_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
            $table->index('current_period_ends_at');
        });

        // 3. SaaS Invoices Table
        Schema::create('saas_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number', 60)->unique();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('saas_subscription_id')->nullable()->constrained('saas_subscriptions')->onDelete('set null');
            $table->date('billing_period_start');
            $table->date('billing_period_end');
            $table->decimal('subtotal', 10, 2);
            $table->decimal('discount_amount', 10, 2)->default(0.00);
            $table->decimal('tax_amount', 10, 2)->default(0.00);
            $table->decimal('total_amount', 10, 2);
            $table->decimal('paid_amount', 10, 2)->default(0.00);
            $table->date('due_date');
            $table->string('status', 30)->default('unpaid'); // draft, unpaid, paid, partially_paid, overdue, void
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
            $table->index('due_date');
        });

        // 4. SaaS Payments Table (FitForge B2B Revenue)
        Schema::create('saas_payments', function (Blueprint $table) {
            $table->id();
            $table->string('payment_reference', 80)->unique();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('saas_invoice_id')->nullable()->constrained('saas_invoices')->onDelete('set null');
            $table->decimal('amount', 10, 2);
            $table->string('payment_method', 50); // Bank Transfer, Stripe, Razorpay, Cash, UPI
            $table->string('transaction_id', 150)->nullable();
            $table->timestamp('payment_date')->useCurrent();
            $table->string('status', 30)->default('verified'); // pending_verification, verified, rejected, refunded
            $table->string('proof_attachment_url', 500)->nullable();
            $table->foreignId('recorded_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('verified_by_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'payment_date']);
            $table->index('status');
        });

        // 5. Customer Support Tickets
        Schema::create('support_tickets', function (Blueprint $table) {
            $table->id();
            $table->string('ticket_number', 50)->unique();
            $table->foreignId('gym_id')->constrained('gyms')->onDelete('cascade');
            $table->foreignId('creator_user_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('assigned_to_user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->string('subject', 200);
            $table->string('category', 60); // billing, technical, kiosk, account, feature
            $table->string('priority', 20)->default('normal'); // low, normal, high, urgent
            $table->string('status', 30)->default('open'); // open, in_progress, waiting_customer, resolved, closed
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['gym_id', 'status']);
            $table->index('status');
        });

        // 6. Support Ticket Replies
        Schema::create('support_ticket_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained('support_tickets')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->boolean('is_internal_note')->default(false);
            $table->text('message');
            $table->string('attachment_url', 500)->nullable();
            $table->timestamps();

            $table->index('ticket_id');
        });

        // 7. Audit Logs Enhancement (Additive columns)
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->string('actor_role', 50)->nullable()->after('user_id');
            $table->foreignId('impersonated_by_id')->nullable()->after('actor_role')->constrained('users')->onDelete('set null');
            $table->text('reason')->nullable()->after('action');
        });

        // 8. Seed Default SaaS Plans
        $now = now();
        DB::table('saas_plans')->insert([
            [
                'name' => 'Starter Club',
                'code' => 'starter',
                'description' => 'Essential tools for boutique studios and single-facility gyms.',
                'price_monthly' => 3999.00,
                'price_quarterly' => 10999.00,
                'price_yearly' => 39999.00,
                'setup_fee' => 0.00,
                'trial_days' => 14,
                'currency' => 'INR',
                'max_members' => 200,
                'max_staff' => 5,
                'max_branches' => 1,
                'storage_limit_mb' => 2048,
                'has_ai_coach' => false,
                'has_custom_domain' => false,
                'has_webrtc_kiosk' => true,
                'has_api_access' => false,
                'status' => 'active',
                'sort_order' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Pro Athletic Club',
                'code' => 'pro',
                'description' => 'Most popular. Comprehensive fitness management with AI biometric calculators & automated billing.',
                'price_monthly' => 7999.00,
                'price_quarterly' => 21999.00,
                'price_yearly' => 79999.00,
                'setup_fee' => 0.00,
                'trial_days' => 14,
                'currency' => 'INR',
                'max_members' => 750,
                'max_staff' => 25,
                'max_branches' => 3,
                'storage_limit_mb' => 10240,
                'has_ai_coach' => true,
                'has_custom_domain' => true,
                'has_webrtc_kiosk' => true,
                'has_api_access' => true,
                'status' => 'active',
                'sort_order' => 2,
                'created_at' => $now,
                'updated_at' => $now,
            ],
            [
                'name' => 'Enterprise Network',
                'code' => 'enterprise',
                'description' => 'Unlimited capacity, white-label portals, dedicated support, and multi-club franchising.',
                'price_monthly' => 14999.00,
                'price_quarterly' => 41999.00,
                'price_yearly' => 149999.00,
                'setup_fee' => 4999.00,
                'trial_days' => 30,
                'currency' => 'INR',
                'max_members' => -1,
                'max_staff' => -1,
                'max_branches' => -1,
                'storage_limit_mb' => 51200,
                'has_ai_coach' => true,
                'has_custom_domain' => true,
                'has_webrtc_kiosk' => true,
                'has_api_access' => true,
                'status' => 'active',
                'sort_order' => 3,
                'created_at' => $now,
                'updated_at' => $now,
            ],
        ]);

        // 9. Backfill existing gyms into saas_subscriptions
        $proPlan = DB::table('saas_plans')->where('code', 'pro')->first();
        if ($proPlan) {
            $gyms = DB::table('gyms')->get();
            foreach ($gyms as $gym) {
                $settings = !empty($gym->settings) ? json_decode($gym->settings, true) : [];
                $planCode = $settings['plan'] ?? 'pro';
                $plan = DB::table('saas_plans')->where('code', $planCode)->first() ?? $proPlan;
                $status = $gym->status === 'active' ? 'active' : ($settings['subscription_status'] ?? 'trialing');

                DB::table('saas_subscriptions')->insert([
                    'gym_id' => $gym->id,
                    'saas_plan_id' => $plan->id,
                    'subscription_code' => 'SUB-' . strtoupper(Str::slug($gym->slug)) . '-' . strtoupper(Str::random(6)),
                    'billing_interval' => 'monthly',
                    'status' => $status,
                    'starts_at' => now()->subMonths(1)->toDateString(),
                    'current_period_starts_at' => now()->toDateString(),
                    'current_period_ends_at' => now()->addMonth()->toDateString(),
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropForeign(['impersonated_by_id']);
            $table->dropColumn(['actor_role', 'impersonated_by_id', 'reason']);
        });

        Schema::dropIfExists('support_ticket_replies');
        Schema::dropIfExists('support_tickets');
        Schema::dropIfExists('saas_payments');
        Schema::dropIfExists('saas_invoices');
        Schema::dropIfExists('saas_subscriptions');
        Schema::dropIfExists('saas_plans');
    }
};
