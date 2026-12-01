<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Booking;
use App\Models\Gym;
use App\Models\MemberProfile;
use App\Models\Package;
use App\Models\Payment;
use App\Models\RefundRequest;
use App\Models\SaasInvoice;
use App\Models\SaasPayment;
use App\Models\SaasPlan;
use App\Models\SaasSubscription;
use App\Models\User;
use App\Modules\Finance\Contracts\PaymentServiceInterface;
use App\Modules\Finance\Contracts\ReceiptServiceInterface;
use App\Modules\Finance\Exceptions\FinancialException;
use App\Modules\SaasBilling\Contracts\SaasBillingServiceInterface;
use App\Modules\SaasBilling\Contracts\SaasSubscriptionLifecycleInterface;
use App\Modules\SaasBilling\Exceptions\InvalidSubscriptionTransitionException;
use App\Modules\SaasBilling\Exceptions\SaasBillingException;
use App\Modules\SaasBilling\Policies\SaasBillingPolicy;
use App\Modules\Tenant\Contracts\TenantContextInterface;
use App\Services\TenantContext;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class Phase3Step32TenantAndSaasBillingSeparationTest extends TestCase
{
    use RefreshDatabase;

    protected User $ownerA;
    protected User $ownerB;
    protected User $managerA;
    protected User $trainerA;
    protected User $memberA;
    protected User $memberB;
    protected User $superAdmin;

    protected Gym $gymA;
    protected Gym $gymB;

    protected SaasPlan $starterPlan;
    protected SaasPlan $proPlan;

    protected SaasSubscription $subscriptionA;
    protected SaasSubscription $subscriptionB;

    protected SaasInvoice $invoiceA;
    protected SaasInvoice $invoiceB;

    protected SaasPayment $saasPaymentA;
    protected SaasPayment $saasPaymentB;

    protected Package $packageA;
    protected Booking $bookingA;
    protected Payment $operationalPaymentA;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Users
        $this->ownerA = User::create([
            'name' => 'Owner Alpha',
            'email' => 'owner.a@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'owner',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->ownerB = User::create([
            'name' => 'Owner Beta',
            'email' => 'owner.b@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'owner',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 2. Gyms
        $this->gymA = Gym::create([
            'owner_id' => $this->ownerA->id,
            'name' => 'FitForge Alpha Facility',
            'slug' => 'fitforge-alpha',
            'status' => 'active',
            'settings' => ['currency' => 'INR', 'plan' => 'pro'],
        ]);
        $this->ownerA->update(['gym_id' => $this->gymA->id]);

        $this->gymB = Gym::create([
            'owner_id' => $this->ownerB->id,
            'name' => 'FitForge Beta Facility',
            'slug' => 'fitforge-beta',
            'status' => 'active',
            'settings' => ['currency' => 'INR', 'plan' => 'starter'],
        ]);
        $this->ownerB->update(['gym_id' => $this->gymB->id]);

        // 3. Operational Staff & Members for Gym A
        $this->managerA = User::create([
            'name' => 'Manager Alpha',
            'email' => 'manager.a@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'manager',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->trainerA = User::create([
            'name' => 'Trainer Alpha',
            'email' => 'trainer.a@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'trainer',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        $this->memberA = User::create([
            'name' => 'Member Alpha One',
            'email' => 'member.a@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'member',
            'gym_id' => $this->gymA->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->memberA->id,
            'gym_id' => $this->gymA->id,
            'member_code' => 'FF-A101',
            'status' => 'active',
            'gender' => 'male',
            'qr_checkin_token' => 'QR-A101',
        ]);

        $this->memberB = User::create([
            'name' => 'Member Beta One',
            'email' => 'member.b@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'member',
            'gym_id' => $this->gymB->id,
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        MemberProfile::create([
            'user_id' => $this->memberB->id,
            'gym_id' => $this->gymB->id,
            'member_code' => 'FF-B101',
            'status' => 'active',
            'gender' => 'female',
            'qr_checkin_token' => 'QR-B101',
        ]);

        $this->superAdmin = User::create([
            'name' => 'Platform Super Admin',
            'email' => 'superadmin.step32@fitforge.com',
            'password' => bcrypt('password'),
            'role' => 'super_admin',
            'status' => 'active',
            'email_verified_at' => now(),
        ]);

        // 4. SaaS Plans
        $this->starterPlan = SaasPlan::firstOrCreate(
            ['code' => 'starter'],
            [
                'name' => 'Starter Plan',
                'price_monthly' => 3999.00,
                'trial_days' => 14,
                'currency' => 'INR',
                'max_members' => 200,
                'max_staff' => 5,
                'max_branches' => 1,
                'storage_limit_mb' => 2048,
                'status' => 'active',
            ]
        );

        $this->proPlan = SaasPlan::firstOrCreate(
            ['code' => 'pro'],
            [
                'name' => 'Pro Plan',
                'price_monthly' => 7999.00,
                'trial_days' => 14,
                'currency' => 'INR',
                'max_members' => 750,
                'max_staff' => 25,
                'max_branches' => 3,
                'storage_limit_mb' => 10240,
                'status' => 'active',
            ]
        );

        // 5. SaaS Subscriptions
        $this->subscriptionA = SaasSubscription::updateOrCreate(
            ['gym_id' => $this->gymA->id],
            [
                'saas_plan_id' => $this->proPlan->id,
                'subscription_code' => 'SUB-ALPHA-001',
                'billing_interval' => 'monthly',
                'status' => 'active',
                'starts_at' => now()->subMonth()->toDateString(),
                'current_period_starts_at' => now()->toDateString(),
                'current_period_ends_at' => now()->addMonth()->toDateString(),
            ]
        );

        $this->subscriptionB = SaasSubscription::updateOrCreate(
            ['gym_id' => $this->gymB->id],
            [
                'saas_plan_id' => $this->starterPlan->id,
                'subscription_code' => 'SUB-BETA-001',
                'billing_interval' => 'monthly',
                'status' => 'active',
                'starts_at' => now()->subMonth()->toDateString(),
                'current_period_starts_at' => now()->toDateString(),
                'current_period_ends_at' => now()->addMonth()->toDateString(),
            ]
        );

        // 6. SaaS Invoices & SaaS Payments
        $this->invoiceA = SaasInvoice::firstOrCreate(
            ['invoice_number' => 'INV-SAAS-A01'],
            [
                'gym_id' => $this->gymA->id,
                'saas_subscription_id' => $this->subscriptionA->id,
                'billing_period_start' => now()->subMonth()->toDateString(),
                'billing_period_end' => now()->toDateString(),
                'subtotal' => 7999.00,
                'total_amount' => 7999.00,
                'paid_amount' => 7999.00,
                'due_date' => now()->toDateString(),
                'status' => 'paid',
            ]
        );

        $this->invoiceB = SaasInvoice::firstOrCreate(
            ['invoice_number' => 'INV-SAAS-B01'],
            [
                'gym_id' => $this->gymB->id,
                'saas_subscription_id' => $this->subscriptionB->id,
                'billing_period_start' => now()->subMonth()->toDateString(),
                'billing_period_end' => now()->toDateString(),
                'subtotal' => 3999.00,
                'total_amount' => 3999.00,
                'paid_amount' => 3999.00,
                'due_date' => now()->toDateString(),
                'status' => 'paid',
            ]
        );

        $this->saasPaymentA = SaasPayment::firstOrCreate(
            ['payment_reference' => 'PAY-SAAS-A01'],
            [
                'gym_id' => $this->gymA->id,
                'saas_invoice_id' => $this->invoiceA->id,
                'amount' => 7999.00,
                'payment_method' => 'Bank Transfer',
                'status' => 'verified',
            ]
        );

        $this->saasPaymentB = SaasPayment::firstOrCreate(
            ['payment_reference' => 'PAY-SAAS-B01'],
            [
                'gym_id' => $this->gymB->id,
                'saas_invoice_id' => $this->invoiceB->id,
                'amount' => 3999.00,
                'payment_method' => 'UPI',
                'status' => 'verified',
            ]
        );

        // 7. Gym Operational Models (Gym A)
        $this->packageA = Package::create([
            'gym_id' => $this->gymA->id,
            'package_name' => 'Monthly Strength',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 3000.00,
            'status' => 'active',
        ]);

        $this->bookingA = Booking::create([
            'gym_id' => $this->gymA->id,
            'user_id' => $this->memberA->id,
            'package_id' => $this->packageA->id,
            'booking_number' => 'BK-ALPHA-01',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'expire_date' => now()->addDays(30)->toDateString(),
            'total_amount' => 3000.00,
            'paid_amount' => 3000.00,
            'balance_due' => 0.00,
            'payment_status' => 'full',
        ]);

        $this->operationalPaymentA = Payment::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'receipt_no' => 'fitforge-alpha-REC-1111222233334444',
            'amount' => 3000.00,
            'payment_method' => 'Cash',
            'payment_date' => now(),
            'note' => 'Operational counter payment',
            'recorded_by_user_id' => $this->ownerA->id,
        ]);

        app(TenantContextInterface::class)->setTenant($this->gymA);
    }

    protected function tearDown(): void
    {
        app(TenantContextInterface::class)->reset();
        parent::tearDown();
    }

    /**
     * Scenario 1: Gym A cannot access Gym B's SaaS subscription.
     */
    public function test_01_gym_a_cannot_access_gym_b_saas_subscription(): void
    {
        $service = app(SaasBillingServiceInterface::class);
        $policy = app(SaasBillingPolicy::class);

        // Policy view check rejects Owner A for Gym B
        $this->assertFalse($policy->viewSubscription($this->ownerA, $this->subscriptionB));

        // Service check throws SaasBillingException 403
        $this->expectException(SaasBillingException::class);
        $service->getGymSubscription($this->gymB, $this->ownerA);
    }

    /**
     * Scenario 2: Gym A cannot access Gym B's SaaS invoices.
     */
    public function test_02_gym_a_cannot_access_gym_b_saas_invoices(): void
    {
        $service = app(SaasBillingServiceInterface::class);
        $policy = app(SaasBillingPolicy::class);

        // Policy view check rejects Owner A for Gym B's invoice
        $this->assertFalse($policy->viewInvoice($this->ownerA, $this->invoiceB));

        // Service check throws SaasBillingException 403
        $this->expectException(SaasBillingException::class);
        $service->getGymInvoices($this->gymB, $this->ownerA);
    }

    /**
     * Scenario 3: Gym A cannot access Gym B's SaaS payments.
     */
    public function test_03_gym_a_cannot_access_gym_b_saas_payments(): void
    {
        $service = app(SaasBillingServiceInterface::class);
        $policy = app(SaasBillingPolicy::class);

        // Policy view check rejects Owner A for Gym B's payment
        $this->assertFalse($policy->viewPayment($this->ownerA, $this->saasPaymentB));

        // Service check throws SaasBillingException 403
        $this->expectException(SaasBillingException::class);
        $service->getGymPayments($this->gymB, $this->ownerA);
    }

    /**
     * Scenario 4: Gym Owner cannot modify platform SaaS plans.
     */
    public function test_04_gym_owner_cannot_modify_platform_saas_plans(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // 1. Service direct call is rejected
        try {
            $service->createPlan([
                'name' => 'Owner Custom Plan',
                'code' => 'owner-custom',
                'price_monthly' => 100,
            ], $this->ownerA);
            $this->fail('Expected SaasBillingException for owner creating platform SaaS plan.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }

        // 2. HTTP endpoint is rejected
        $response = $this->actingAs($this->ownerA)->post('/super-admin/saas/plans', [
            'name' => 'Unauthorized Plan',
            'code' => 'unauthorized-code',
            'price_monthly' => 500,
        ]);
        $response->assertStatus(403);
    }

    /**
     * Scenario 5: Gym Owner cannot modify their subscription status through unauthorized endpoints.
     */
    public function test_05_gym_owner_cannot_modify_subscription_status_through_unauthorized_endpoints(): void
    {
        $lifecycle = app(SaasSubscriptionLifecycleInterface::class);

        // 1. Service transition call is rejected
        try {
            $lifecycle->transition($this->subscriptionA, 'cancelled', $this->ownerA);
            $this->fail('Expected SaasBillingException for owner transitioning subscription status.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }

        // 2. HTTP endpoint is rejected
        $resAssign = $this->actingAs($this->ownerA)->post("/super-admin/saas/subscriptions/assign", [
            'plan_id' => $this->starterPlan->id,
            'billing_interval' => 'monthly',
            'status' => 'cancelled',
        ]);
        $resAssign->assertStatus(403);

        $resApi = $this->actingAs($this->ownerA)->post("/api/super-admin/gyms/{$this->gymA->id}/subscription", [
            'plan' => 'starter',
            'subscription_status' => 'cancelled',
        ]);
        $resApi->assertStatus(403);
    }

    /**
     * Scenario 6: Manager cannot access platform SaaS billing.
     */
    public function test_06_manager_cannot_access_platform_saas_billing(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // 1. Service rejects manager
        try {
            $service->getGymSubscription($this->gymA, $this->managerA);
            $this->fail('Expected SaasBillingException for manager accessing SaaS subscription.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }

        // 2. HTTP endpoints reject manager
        $this->actingAs($this->managerA)->get('/super-admin/saas')->assertStatus(403);
        $this->actingAs($this->managerA)->get('/super-admin/finance')->assertStatus(403);
        $this->actingAs($this->managerA)->get('/super-admin/saas/plans')->assertStatus(403);
    }

    /**
     * Scenario 7: Trainer cannot access platform SaaS billing.
     */
    public function test_07_trainer_cannot_access_platform_saas_billing(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // 1. Service rejects trainer
        try {
            $service->getGymSubscription($this->gymA, $this->trainerA);
            $this->fail('Expected SaasBillingException for trainer accessing SaaS subscription.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }

        // 2. HTTP endpoints reject trainer
        $this->actingAs($this->trainerA)->get('/super-admin/saas')->assertStatus(403);
        $this->actingAs($this->trainerA)->get('/super-admin/finance')->assertStatus(403);
    }

    /**
     * Scenario 8: Member cannot access platform SaaS billing.
     */
    public function test_08_member_cannot_access_platform_saas_billing(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // 1. Service rejects member
        try {
            $service->getGymSubscription($this->gymA, $this->memberA);
            $this->fail('Expected SaasBillingException for member accessing SaaS subscription.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
        }

        // 2. HTTP endpoints reject member
        $this->actingAs($this->memberA)->get('/super-admin/saas')->assertStatus(403);
        $this->actingAs($this->memberA)->get('/super-admin/finance')->assertStatus(403);
    }

    /**
     * Scenario 9: Gym operational finance cannot bypass tenant scopes.
     */
    public function test_09_gym_operational_finance_cannot_bypass_tenant_scopes(): void
    {
        // When tenant context is set to Gym A:
        app(TenantContextInterface::class)->setTenant($this->gymA);
        $paymentsA = Payment::all();
        $this->assertTrue($paymentsA->contains('id', $this->operationalPaymentA->id));

        // When tenant context is set to Gym B:
        app(TenantContextInterface::class)->setTenant($this->gymB);
        $paymentsB = Payment::all();
        $this->assertFalse($paymentsB->contains('id', $this->operationalPaymentA->id));

        // Reset back to Gym A
        app(TenantContextInterface::class)->setTenant($this->gymA);
    }

    /**
     * Scenario 10: Manipulated gym_id cannot grant access to another gym's records.
     */
    public function test_10_manipulated_gym_id_cannot_grant_access_to_another_gym_records(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // Owner A submits gym_id of Gym B
        try {
            $service->getGymSubscription($this->gymB->id, $this->ownerA);
            $this->fail('Expected SaasBillingException for manipulated gym_id parameter.');
        } catch (SaasBillingException $e) {
            $this->assertEquals(403, $e->getStatusCode());
            $this->assertStringContainsString('not authorized', $e->getMessage());
        }
    }

    /**
     * Scenario 11: Direct model relationships cannot leak another gym's financial records.
     */
    public function test_11_direct_model_relationships_cannot_leak_another_gym_financial_records(): void
    {
        $policy = app(SaasBillingPolicy::class);

        // Invoices and subscriptions accessed via relationships are still validated by policy
        $this->assertFalse($policy->viewSubscription($this->ownerA, $this->gymB->saasSubscription));
        $this->assertFalse($policy->viewInvoice($this->ownerA, $this->gymB->saasInvoices->first()));
        $this->assertFalse($policy->viewPayment($this->ownerA, $this->gymB->saasPayments->first()));
    }

    /**
     * Scenario 12: Platform billing remains accessible to authorized Super Admin operations without active gym tenant context.
     */
    public function test_12_platform_billing_accessible_to_super_admin_without_active_gym_tenant_context(): void
    {
        // Clear tenant context entirely
        app(TenantContextInterface::class)->reset();
        $this->assertFalse(app(TenantContextInterface::class)->hasTenant());

        // Platform Super Admin queries non-tenanted SaaS models
        $plans = SaasPlan::all();
        $this->assertGreaterThanOrEqual(2, $plans->count());

        $subscriptions = SaasSubscription::all();
        $this->assertGreaterThanOrEqual(2, $subscriptions->count());

        $invoices = SaasInvoice::all();
        $this->assertGreaterThanOrEqual(2, $invoices->count());

        $payments = SaasPayment::all();
        $this->assertGreaterThanOrEqual(2, $payments->count());

        // Service methods work cleanly without tenant
        $service = app(SaasBillingServiceInterface::class);
        $allPlans = $service->getPlans();
        $this->assertNotEmpty($allPlans);
    }

    /**
     * Scenario 13: Super Admin support-session restrictions remain intact.
     */
    public function test_13_super_admin_support_session_restrictions_remain_intact(): void
    {
        $policy = app(SaasBillingPolicy::class);

        // Super Admin in support session targeting Gym A
        session([
            'support_session' => [
                'gym_id' => $this->gymA->id,
                'super_admin_id' => $this->superAdmin->id,
                'expires_at' => now()->addMinutes(20)->timestamp,
            ],
        ]);

        // Allowed for Gym A
        $this->assertTrue($policy->viewSubscription($this->superAdmin, $this->subscriptionA));

        // Strictly forbidden for Gym B (cannot snoop on another gym while in support session)
        $this->assertFalse($policy->viewSubscription($this->superAdmin, $this->subscriptionB));

        session()->forget('support_session');
    }

    /**
     * Scenario 14: Support impersonation cannot perform prohibited financial mutations.
     */
    public function test_14_support_impersonation_cannot_perform_prohibited_financial_mutations(): void
    {
        session([
            'support_session' => [
                'gym_id' => $this->gymA->id,
                'super_admin_id' => $this->superAdmin->id,
                'expires_at' => now()->addMinutes(20)->timestamp,
            ],
        ]);

        // Prohibited SaaS billing mutation during support session
        $response = $this->actingAs($this->superAdmin)->post('/settings/billing/plan', [
            'plan' => 'starter',
        ]);
        $response->assertStatus(403);

        session()->forget('support_session');
    }

    /**
     * Scenario 15: Owner financial access remains functional.
     */
    public function test_15_owner_financial_access_remains_functional(): void
    {
        app(TenantContextInterface::class)->setTenant($this->gymA);
        $paymentService = app(PaymentServiceInterface::class);
        $receiptService = app(ReceiptServiceInterface::class);

        // Owner can reconcile gym
        $reconciliation = $paymentService->reconcileGym($this->gymA);
        $this->assertTrue($reconciliation['is_fully_reconciled']);

        // Owner can authorize receipt
        $this->actingAs($this->ownerA);
        $receiptService->authorizeReceiptAccess($this->ownerA, $this->bookingA);
        $this->assertTrue(true);
    }

    /**
     * Scenario 16: Manager assigned-refund-only access remains intact.
     */
    public function test_16_manager_assigned_refund_only_access_remains_intact(): void
    {
        $refund = RefundRequest::create([
            'gym_id' => $this->gymA->id,
            'booking_id' => $this->bookingA->id,
            'user_id' => $this->memberA->id,
            'requested_by_user_id' => $this->memberA->id,
            'assigned_to_user_id' => $this->managerA->id,
            'requested_amount' => 500.00,
            'status' => 'pending',
            'reason' => 'Schedule conflict',
        ]);

        // Assigned Manager cannot approve or process refunds
        $this->actingAs($this->managerA);
        $financialService = app(PaymentServiceInterface::class);

        $this->expectException(FinancialException::class);
        $this->expectExceptionMessage('Only executive gym owners possess authorization');
        $financialService->processRefund($refund, 'approve', 'Attempt', $this->managerA);
    }

    /**
     * Scenario 17: Manager cannot access general payments or financial reports.
     */
    public function test_17_manager_cannot_access_general_payments_or_financial_reports(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // Manager cannot access general receipts
        $this->actingAs($this->managerA);
        $this->expectException(HttpException::class);
        $receiptService->authorizeReceiptAccess($this->managerA, $this->bookingA);
    }

    /**
     * Scenario 18: Member receipt ownership checks remain intact.
     */
    public function test_18_member_receipt_ownership_checks_remain_intact(): void
    {
        $receiptService = app(ReceiptServiceInterface::class);

        // Member A can view own receipt
        $receiptService->authorizeReceiptAccess($this->memberA, $this->bookingA);
        $this->assertTrue(true);

        // Member B cannot view Member A's receipt
        $this->expectException(HttpException::class);
        $receiptService->authorizeReceiptAccess($this->memberB, $this->bookingA);
    }

    /**
     * Scenario 19: Historical SaaS billing records remain accessible to legitimate owners.
     */
    public function test_19_historical_saas_billing_records_remain_accessible_to_legitimate_owners(): void
    {
        $service = app(SaasBillingServiceInterface::class);

        // Owner A can legitimately access Gym A's subscription, invoices, and payments
        $sub = $service->getGymSubscription($this->gymA, $this->ownerA);
        $this->assertNotNull($sub);
        $this->assertEquals($this->subscriptionA->id, $sub->id);

        $invoices = $service->getGymInvoices($this->gymA, $this->ownerA);
        $this->assertCount(1, $invoices);
        $this->assertEquals($this->invoiceA->id, $invoices->first()->id);

        $payments = $service->getGymPayments($this->gymA, $this->ownerA);
        $this->assertCount(1, $payments);
        $this->assertEquals($this->saasPaymentA->id, $payments->first()->id);
    }

    /**
     * Scenario 20: Subscription lifecycle transitions reject unauthorized or invalid changes.
     */
    public function test_20_subscription_lifecycle_transitions_reject_unauthorized_or_invalid_changes(): void
    {
        $lifecycle = app(SaasSubscriptionLifecycleInterface::class);

        // 1. Invalid status name rejected
        try {
            $lifecycle->transition($this->subscriptionA, 'infinite_vip', $this->superAdmin);
            $this->fail('Expected InvalidSubscriptionTransitionException for unknown state.');
        } catch (InvalidSubscriptionTransitionException $e) {
            $this->assertStringContainsString('not a recognized SaaS subscription', $e->getMessage());
        }

        // 2. Disallowed transition rejected (e.g. cancelled -> past_due directly without active)
        $this->subscriptionA->update(['status' => 'cancelled']);
        try {
            $lifecycle->transition($this->subscriptionA, 'past_due', $this->superAdmin);
            $this->fail('Expected InvalidSubscriptionTransitionException for disallowed DAG transition.');
        } catch (InvalidSubscriptionTransitionException $e) {
            $this->assertStringContainsString('rejects transition', $e->getMessage());
        }

        // 3. Permitted transition succeeds (cancelled -> active)
        $updated = $lifecycle->transition($this->subscriptionA, 'active', $this->superAdmin, 'Account reinstated upon settlement');
        $this->assertEquals('active', $updated->status);

        // 4. Canonical status 'suspended' transition
        $suspended = $lifecycle->transition($this->subscriptionA, 'suspended', $this->superAdmin, 'Administrative hold');
        $this->assertEquals('suspended', $suspended->status);
        $this->assertTrue($suspended->isSuspended());

        // Confirm suspension touches ZERO operational records
        $this->assertDatabaseHas('bookings', ['id' => $this->bookingA->id]);
        $this->assertDatabaseHas('payments', ['id' => $this->operationalPaymentA->id]);
        $this->assertDatabaseHas('packages', ['id' => $this->packageA->id]);

        // 5. Backward-compatible alias 'paused' maps to canonical 'suspended'
        $reactivated = $lifecycle->transition($this->subscriptionA, 'active', $this->superAdmin);
        $paused = $lifecycle->transition($reactivated, 'paused', $this->superAdmin, 'Legacy alias test');
        $this->assertEquals('suspended', $paused->status, "Status 'paused' must map to canonical 'suspended'.");
        $this->assertTrue($paused->isSuspended());
    }
}
