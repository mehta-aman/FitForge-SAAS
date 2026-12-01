<?php

namespace App\Http\Controllers;

use App\Services\TenantContext;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RootDomainDispatcherController extends Controller
{
    public function __construct(
        protected TenantContext $tenantContext,
        protected PublicGymPortalController $portalController
    ) {}

    /**
     * Dispatch root route ('/') to either:
     * 1. Tenant Public Gym Portal ({slug}.fitforge.com or {slug}.localhost)
     * 2. B2B SaaS Platform Landing Page (fitforge.app or localhost)
     */
    public function index(Request $request): Response
    {
        $tenant = $this->tenantContext->getTenant();
        $isTenantDomain = (bool) $request->attributes->get('is_tenant_domain', false);

        if ($isTenantDomain && $tenant && !empty($tenant->slug)) {
            // Visitor accessed via tenant subdomain or mapped custom domain
            return $this->portalController->show($tenant->slug);
        }

        // Visitor accessed via SaaS platform root domain
        $saasPlans = [
            [
                'id' => 'starter',
                'name' => 'Starter Club',
                'badge' => 'Single Facility',
                'price_inr' => '₹3,999',
                'price_usd' => '$49',
                'period' => '/ month',
                'popular' => false,
                'description' => 'Essential gym management system for independent fitness clubs and boutique studios.',
                'features' => [
                    'Up to 200 active gym members',
                    'Contactless QR reception kiosk station',
                    '430+ exercise catalog & routine builder',
                    'Digital glass member pass & check-in QR',
                    'Standard payment logging & tax receipts',
                    'Basic daily attendance logs',
                    'Standard email support',
                ],
                'cta' => 'Register Starter Club',
            ],
            [
                'id' => 'pro',
                'name' => 'Pro Athletic Club',
                'badge' => 'Most Popular',
                'price_inr' => '₹7,999',
                'price_usd' => '$99',
                'period' => '/ month',
                'popular' => true,
                'description' => 'Complete gym operating system with RBAC shields, advanced lifecycle automation, and custom subdomain.',
                'features' => [
                    'Up to 750 active gym members',
                    'Dedicated cloud subdomain ({your-gym}.fitforge.com)',
                    'Granular Spatie RBAC & Option A Financial Shield',
                    'Rule A, B, C membership lifecycle automation',
                    'Automated 60-day freeze ceilings & sequential renewals',
                    'Two-step case-by-case refund approval workflow',
                    'Mifflin–St Jeor BMR/TDEE biometric engine',
                    'Interactive rest countdown timer & volume tracking',
                    'Priority 24/7 technical support & SLA',
                ],
                'cta' => 'Register Pro Club',
            ],
            [
                'id' => 'enterprise',
                'name' => 'Enterprise Network',
                'badge' => 'Multi-Facility Chains',
                'price_inr' => '₹14,999',
                'price_usd' => '$199',
                'period' => '/ month',
                'popular' => false,
                'description' => 'For gym chains, franchise networks, and high-volume fitness complexes requiring custom domains.',
                'features' => [
                    'Unlimited active gym members & facilities',
                    'Custom apex domain SSL support (gym.yourbrand.com)',
                    'Multi-location centralized executive overview',
                    'Custom payment gateway & Stripe/Razorpay routing',
                    'Full API access & biometric hardware integration',
                    'Dedicated account manager & staff onboarding training',
                    'Custom bespoke branding & CSS token styling',
                    '99.98% uptime SLA with daily off-site backups',
                ],
                'cta' => 'Register Enterprise',
            ],
        ];

        return Inertia::render('welcome', [
            'saasPlans' => $saasPlans,
        ]);
    }
}
