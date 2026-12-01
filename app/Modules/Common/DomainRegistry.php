<?php

namespace App\Modules\Common;

use App\Modules\Common\Contracts\DomainModuleInterface;
use App\Modules\Common\Exceptions\InvalidDomainDependencyException;
use InvalidArgumentException;

class DomainRegistry
{
    // The 14 Approved FitForge Domains
    public const DOMAIN_IDENTITY = 'Identity';
    public const DOMAIN_TENANT = 'Tenant';
    public const DOMAIN_SAAS_BILLING = 'SaasBilling';
    public const DOMAIN_GOVERNANCE = 'Governance';
    public const DOMAIN_PLATFORM_SERVICES = 'PlatformServices';
    public const DOMAIN_MEMBER = 'Member';
    public const DOMAIN_STAFF = 'Staff';
    public const DOMAIN_MEMBERSHIP = 'Membership';
    public const DOMAIN_FINANCE = 'Finance';
    public const DOMAIN_ATTENDANCE = 'Attendance';
    public const DOMAIN_OPERATIONS = 'Operations';
    public const DOMAIN_FITNESS = 'Fitness';
    public const DOMAIN_COACHING = 'Coaching';
    public const DOMAIN_BIOMETRICS = 'Biometrics';

    /**
     * Canonical 14-domain inventory with architectural metadata.
     *
     * @var array<string, array{
     *     name: string,
     *     context: string,
     *     responsibility: string,
     *     canonical_entities: array<string>,
     *     tenancy_scope: string,
     *     allowed_dependencies: array<string>
     * }>
     */
    protected static array $domains = [
        self::DOMAIN_IDENTITY => [
            'name' => self::DOMAIN_IDENTITY,
            'context' => 'Platform Core',
            'responsibility' => 'Global human credentials, Fortify 2FA, WebAuthn passkeys, sessions, unified authentication.',
            'canonical_entities' => ['User', 'Passkey'],
            'tenancy_scope' => 'global',
            'allowed_dependencies' => [],
        ],
        self::DOMAIN_TENANT => [
            'name' => self::DOMAIN_TENANT,
            'context' => 'Platform Core',
            'responsibility' => 'Facility master records, onboarding approvals, subdomain/slug routing, operational settings, lifecycle states.',
            'canonical_entities' => ['Gym'],
            'tenancy_scope' => 'mixed',
            'allowed_dependencies' => [self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_SAAS_BILLING => [
            'name' => self::DOMAIN_SAAS_BILLING,
            'context' => 'Platform Commerce',
            'responsibility' => 'B2B SaaS product tiers, subscription lifecycle, quotas/entitlements, B2B invoices, SaaS payment verification.',
            'canonical_entities' => ['SaasPlan', 'SaasSubscription', 'SaasInvoice', 'SaasPayment'],
            'tenancy_scope' => 'platform',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_GOVERNANCE => [
            'name' => self::DOMAIN_GOVERNANCE,
            'context' => 'Platform Core',
            'responsibility' => 'Forensic audit trails, Super Admin authorization, cryptographic dual-context support sessions, security posture.',
            'canonical_entities' => ['AuditLog'],
            'tenancy_scope' => 'global',
            'allowed_dependencies' => [self::DOMAIN_IDENTITY, self::DOMAIN_TENANT],
        ],
        self::DOMAIN_PLATFORM_SERVICES => [
            'name' => self::DOMAIN_PLATFORM_SERVICES,
            'context' => 'Platform Services',
            'responsibility' => 'Master exercise catalog (gym_id IS NULL), customer support ticketing, announcements, feature flags, health checks.',
            'canonical_entities' => ['SupportTicket', 'SupportTicketReply'],
            'tenancy_scope' => 'mixed',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_MEMBER => [
            'name' => self::DOMAIN_MEMBER,
            'context' => 'Gym Operations',
            'responsibility' => 'Athlete onboarding, personal profiles, member codes (FF-XXXXX), QR check-in tokens, emergency contacts, medical constraints.',
            'canonical_entities' => ['MemberProfile'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_STAFF => [
            'name' => self::DOMAIN_STAFF,
            'context' => 'Gym Operations',
            'responsibility' => 'Facility staff roster, cryptographic invitation pipeline, role modifications, staff deactivation, employee profiles.',
            'canonical_entities' => ['FacilityInvitation', 'EmployeeProfile'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_MEMBERSHIP => [
            'name' => self::DOMAIN_MEMBERSHIP,
            'context' => 'Gym Commerce',
            'responsibility' => 'Package pricing tiers, member bookings/contracts, Rule B early renewals, Rule A freeze & unfreeze mechanics.',
            'canonical_entities' => ['Package', 'Booking', 'Category', 'MembershipFreeze'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_MEMBER],
        ],
        self::DOMAIN_FINANCE => [
            'name' => self::DOMAIN_FINANCE,
            'context' => 'Gym Commerce',
            'responsibility' => 'Member counter payments (POS), {slug}-REC-XXXX receipts, PDF generator, refund lifecycle (request, review, execute), ledger exports.',
            'canonical_entities' => ['Payment', 'RefundRequest'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_MEMBER, self::DOMAIN_MEMBERSHIP],
        ],
        self::DOMAIN_ATTENDANCE => [
            'name' => self::DOMAIN_ATTENDANCE,
            'context' => 'Gym Operations',
            'responsibility' => 'Reception scanner check-in, desk kiosk check-in, cooldown enforcement, floor occupancy counter, checkout calculation.',
            'canonical_entities' => ['Attendance'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_MEMBER, self::DOMAIN_MEMBERSHIP],
        ],
        self::DOMAIN_OPERATIONS => [
            'name' => self::DOMAIN_OPERATIONS,
            'context' => 'Gym Operations',
            'responsibility' => 'Facility lost & found intake/claim verification, staff operational task checklists, member habit tracking.',
            'canonical_entities' => ['LostAndFound', 'Task', 'Reminder'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY],
        ],
        self::DOMAIN_FITNESS => [
            'name' => self::DOMAIN_FITNESS,
            'context' => 'Fitness & Coaching',
            'responsibility' => 'Facility custom exercises, workout routines, preset training splits, interactive set logging, rest timers.',
            'canonical_entities' => ['Exercise', 'Workout', 'WorkoutExercise'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY, self::DOMAIN_BIOMETRICS],
        ],
        self::DOMAIN_COACHING => [
            'name' => self::DOMAIN_COACHING,
            'context' => 'Fitness & Coaching',
            'responsibility' => 'Explicit trainer-athlete assignments (trainer_member_assignments), assigned roster scoping, coaching progress notes.',
            'canonical_entities' => ['TrainerMemberAssignment'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_STAFF, self::DOMAIN_MEMBER, self::DOMAIN_FITNESS, self::DOMAIN_BIOMETRICS],
        ],
        self::DOMAIN_BIOMETRICS => [
            'name' => self::DOMAIN_BIOMETRICS,
            'context' => 'Fitness & Coaching',
            'responsibility' => 'Anthropometric measurements ledger, Mifflin-St Jeor engine (BMR, TDEE, macros, BMI), consistency streaks, volume progression.',
            'canonical_entities' => ['Measurement', 'Goal', 'Streak', 'ProgressLog'],
            'tenancy_scope' => 'tenant-scoped',
            'allowed_dependencies' => [self::DOMAIN_TENANT, self::DOMAIN_IDENTITY, self::DOMAIN_MEMBER],
        ],
    ];

    /**
     * Return all registered domains.
     *
     * @return array<string, array{
     *     name: string,
     *     context: string,
     *     responsibility: string,
     *     canonical_entities: array<string>,
     *     tenancy_scope: string,
     *     allowed_dependencies: array<string>
     * }>
     */
    public static function getDomains(): array
    {
        return static::$domains;
    }

    /**
     * Check if a domain is registered.
     */
    public static function hasDomain(string $name): bool
    {
        return isset(static::$domains[$name]);
    }

    /**
     * Get metadata for a specific domain.
     */
    public static function getDomain(string $name): ?array
    {
        return static::$domains[$name] ?? null;
    }

    /**
     * Register a new domain or module instance, preventing duplicate registrations.
     */
    public static function register(DomainModuleInterface|array $domain): void
    {
        $name = is_array($domain) ? ($domain['name'] ?? null) : $domain->getName();
        if (!$name) {
            throw new InvalidArgumentException('Domain registration requires a valid domain name.');
        }

        if (static::hasDomain($name)) {
            throw new InvalidArgumentException("Domain '{$name}' is already registered in FitForge. Duplicate registration prohibited.");
        }

        if (is_array($domain)) {
            static::$domains[$name] = [
                'name' => $name,
                'context' => $domain['context'] ?? 'Custom Extension',
                'responsibility' => $domain['responsibility'] ?? '',
                'canonical_entities' => $domain['canonical_entities'] ?? [],
                'tenancy_scope' => $domain['tenancy_scope'] ?? 'tenant-scoped',
                'allowed_dependencies' => $domain['allowed_dependencies'] ?? [],
            ];
        } else {
            static::$domains[$name] = [
                'name' => $name,
                'context' => $domain->getContext(),
                'responsibility' => $domain->getResponsibility(),
                'canonical_entities' => $domain->getCanonicalEntities(),
                'tenancy_scope' => $domain->getTenancyScope(),
                'allowed_dependencies' => $domain->getAllowedDependencies(),
            ];
        }
    }

    /**
     * Verify if a cross-domain dependency is allowed according to the architecture DAG.
     */
    public static function isDependencyAllowed(string $fromDomain, string $toDomain): bool
    {
        // Same domain is always allowed
        if ($fromDomain === $toDomain) {
            return true;
        }

        if (!static::hasDomain($fromDomain) || !static::hasDomain($toDomain)) {
            return false;
        }

        // Strict Architectural Rule: Gym Operational domains can NEVER depend on SaasBilling
        $gymOperationalDomains = [
            self::DOMAIN_MEMBER,
            self::DOMAIN_STAFF,
            self::DOMAIN_MEMBERSHIP,
            self::DOMAIN_FINANCE,
            self::DOMAIN_ATTENDANCE,
            self::DOMAIN_OPERATIONS,
            self::DOMAIN_FITNESS,
            self::DOMAIN_COACHING,
            self::DOMAIN_BIOMETRICS,
        ];

        if (in_array($fromDomain, $gymOperationalDomains, true) && $toDomain === self::DOMAIN_SAAS_BILLING) {
            return false;
        }

        // SaasBilling cannot depend on Gym Operational Commerce (Finance)
        if ($fromDomain === self::DOMAIN_SAAS_BILLING && $toDomain === self::DOMAIN_FINANCE) {
            return false;
        }

        // Foundation (Identity) can never depend on business domains
        if ($fromDomain === self::DOMAIN_IDENTITY) {
            return false;
        }

        $allowed = static::$domains[$fromDomain]['allowed_dependencies'] ?? [];

        return in_array($toDomain, $allowed, true);
    }

    /**
     * Validate dependency and throw InvalidDomainDependencyException if prohibited.
     *
     * @throws InvalidDomainDependencyException
     */
    public static function validateDependency(string $fromDomain, string $toDomain): void
    {
        if (!static::isDependencyAllowed($fromDomain, $toDomain)) {
            $reason = '';
            if ($toDomain === self::DOMAIN_SAAS_BILLING) {
                $reason = 'Platform Commerce (SaasBilling) cannot be accessed by Gym Operational domains. Segregation of SaaS and Gym revenue is mandatory.';
            } elseif ($fromDomain === self::DOMAIN_IDENTITY) {
                $reason = 'Identity is foundation tier and cannot depend on higher-level business domains.';
            } else {
                $reason = "'{$toDomain}' is not in the declared allowed dependencies list for '{$fromDomain}'.";
            }

            throw new InvalidDomainDependencyException($fromDomain, $toDomain, $reason);
        }
    }
}
