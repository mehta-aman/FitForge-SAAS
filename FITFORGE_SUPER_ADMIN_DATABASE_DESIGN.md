# FitForge — Super Admin Database Design & Data Architecture
**Document Version:** 2.0.0  
**Scope:** Multi-Tenant Core Architecture & B2B SaaS Subscriptions  
**Database Engine:** PostgreSQL 16+ / MySQL 8.0+

---

## 1. Architectural Principles & Additive Design

FitForge maintains strict data integrity across two distinct business domains:

1. **B2B SaaS Licensing Ledger:** Tracks FitForge's platform revenue collected from gym businesses (`saas_plans`, `saas_subscriptions`, `saas_invoices`, `saas_payments`).
2. **Gym Tenant Operations Ledger:** Tracks individual gym revenues, memberships, attendances, and workouts collected by gyms from their member athletes (`gyms`, `users`, `packages`, `bookings`, `payments`, `attendances`).

**Zero Duplication Rule:** The Super Admin Console does not create duplicate gym, member, payment, or membership tables. Instead, it reuses the authoritative business records already powering the application.

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    GYM ||--o{ SAAS_SUBSCRIPTION : holds
    SAAS_PLAN ||--o{ SAAS_SUBSCRIPTION : defines
    SAAS_SUBSCRIPTION ||--o{ SAAS_INVOICE : generates
    SAAS_INVOICE ||--o{ SAAS_PAYMENT : collects
    GYM ||--o{ USER : employs_or_enrolls
    GYM ||--o{ PACKAGE : offers
    USER ||--o{ BOOKING : purchases
    PACKAGE ||--o{ BOOKING : contracts
    BOOKING ||--o{ PAYMENT : pays_member_fee
    GYM ||--o{ SUPPORT_TICKET : opens
    USER ||--o{ SUPPORT_TICKET : creates
    SUPPORT_TICKET ||--o{ SUPPORT_TICKET_REPLY : contains
    USER ||--o{ AUDIT_LOG : generates_action

    SAAS_PLAN {
        bigint id PK
        string name
        string code
        decimal price_monthly
        decimal price_quarterly
        decimal price_yearly
        decimal setup_fee
        int trial_days
        int max_members
        int max_staff
        int max_branches
        int storage_limit_mb
        boolean has_ai_coach
        boolean has_custom_domain
        boolean has_webrtc_kiosk
        boolean has_api_access
        string status
    }

    SAAS_SUBSCRIPTION {
        bigint id PK
        string subscription_code UK
        bigint gym_id FK
        bigint saas_plan_id FK
        string billing_cycle
        decimal amount
        string currency
        timestamp starts_at
        timestamp current_period_starts_at
        timestamp current_period_ends_at
        string status
        boolean auto_renew
    }

    SAAS_INVOICE {
        bigint id PK
        string invoice_number UK
        bigint gym_id FK
        bigint saas_subscription_id FK
        date billing_period_start
        date billing_period_end
        decimal subtotal
        decimal discount_amount
        decimal tax_amount
        decimal total_amount
        decimal paid_amount
        date due_date
        string status
    }

    SAAS_PAYMENT {
        bigint id PK
        string payment_reference UK
        bigint gym_id FK
        bigint saas_invoice_id FK
        decimal amount
        string currency
        string payment_method
        string transaction_id
        timestamp payment_date
        string status
        bigint recorded_by_user_id FK
        bigint verified_by_user_id FK
    }

    SUPPORT_TICKET {
        bigint id PK
        string ticket_number UK
        bigint gym_id FK
        bigint creator_user_id FK
        bigint assigned_to_user_id FK
        string subject
        string category
        string priority
        string status
        timestamp resolved_at
    }

    SUPPORT_TICKET_REPLY {
        bigint id PK
        bigint ticket_id FK
        bigint user_id FK
        boolean is_internal_note
        text message
    }

    AUDIT_LOG {
        bigint id PK
        bigint gym_id FK
        bigint user_id FK
        string actor_role
        bigint impersonated_by_id
        string action
        string entity_type
        bigint entity_id
        json old_values
        json new_values
        string ip_address
        string user_agent
        text reason
    }
```

---

## 3. Schema Definitions

### A. FitForge SaaS Subscription Engine (Additive Tables)

1. **`saas_plans`:**
   - Defines platform subscription tiers (`starter`, `pro`, `enterprise`).
   - Stores feature entitlements: `has_ai_coach`, `has_custom_domain`, `has_webrtc_kiosk`, `has_api_access`.
   - Stores operational quotas: `max_members`, `max_staff`, `max_branches`, `storage_limit_mb`.

2. **`saas_subscriptions`:**
   - Tracks tenant contractual agreements.
   - Manages billing intervals (`monthly`, `quarterly`, `yearly`), trial periods, and auto-renewal states.
   - Enforces automatic subscription extension upon verified payment receipt.

3. **`saas_invoices`:**
   - Issues formal B2B billing records for platform usage.
   - Calculates subtotal, tax amount, discounts, and outstanding balance due.

4. **`saas_payments`:**
   - FitForge platform receivables ledger.
   - Completely isolated from tenant gym athlete fees (`payments`).
   - Supports manual bank transfer verification with audit trails (`recorded_by_user_id`, `verified_by_user_id`).

### B. Customer Support Desk (Additive Tables)

1. **`support_tickets`:**
   - Central ticketing queue for gym owners and administrators.
   - Tracks severity (`critical`, `high`, `medium`, `low`) and category (`technical`, `billing`, `hardware`, `general`).

2. **`support_ticket_replies`:**
   - Threaded conversation messages.
   - Features `is_internal_note` boolean to isolate internal staff discussions from customer-facing replies.

### C. Forensic Security Audit Enhancements (`audit_logs`)

The existing `audit_logs` table was extended with three additive columns:
- `actor_role`: The authenticated user's role at the time of the mutation.
- `impersonated_by_id`: The ID of the Super Admin who initiated an impersonated session.
- `reason`: The administrative justification provided by the operator.
