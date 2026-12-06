# FitForge — Super Admin Complete Feature Matrix
**Document Version:** 2.0.0  
**Scope:** 54 Functional Administrative Screens, Workspaces, and Capabilities  
**Status:** Fully Implemented & Production Ready

---

## 1. Feature Matrix by Navigation Group

### Group A: Overview

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 1 | Platform Dashboard | `/super-admin/dashboard` | `DashboardController@index` | `Gym`, `User`, `SaasPayment`, `SaasSubscription`, `AuditLog` | 15 live database KPIs, 6-month SaaS revenue chart, plan distribution, pending application alerts, recent activities |
| 2 | Platform Analytics | `/super-admin/analytics` | `DashboardController@analytics` | `Gym`, `User`, `Booking`, `SaasSubscription` | 90d/180d/1y time-series subscriber trajectory, tier distribution, gym geographic density |
| 3 | Recent Activities | `/super-admin/activities` | `DashboardController@activities` | `AuditLog`, `User`, `Gym` | Live forensic event stream across all tenants with actor and impersonation details |

---

### Group B: Business Management

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 4 | All Gyms & Studios | `/super-admin/gyms` | `GymController@index` | `Gym`, `User`, `SaasPlan`, `SaasSubscription` | Master multi-tenant directory, multi-column search, status filters, bulk lifecycle toggles |
| 5 | Pending Applications | `/super-admin/gyms/pending` | `GymController@pending` | `Gym`, `User` | Verification queue for onboarding gyms, 1-click approval with starter packages, rejection with reason |
| 6 | 17-Tab Gym Workspace | `/super-admin/gyms/{gym}` | `GymController@show` | All tenant entities | Complete 360-degree tenant cockpit (17 distinct data tabs) |
| 7 | Gym Owners | `/super-admin/owners` | `GymController@owners` | `User`, `Gym` | Cross-tenant directory of verified facility proprietors |
| 8 | Gym Administrators | `/super-admin/administrators` | `GymController@administrators` | `User`, `Gym` | Facility managers and staff granted administrative authority |
| 9 | All Staff & Coaches | `/super-admin/staff` | `StaffController@index` | `User`, `Gym`, `EmployeeProfile` | Trainers, coaches, and staff across facilities with designation and specialization tracking |
| 10 | All Gym Members | `/super-admin/members` | `MemberController@index` | `User`, `Gym`, `MemberProfile`, `Booking` | Global athlete directory, member code search, active pass badge, status filter |
| 11 | Member Profile Detail | `/super-admin/members/{user}` | `MemberController@show` | `User`, `MemberProfile`, `Booking`, `Attendance` | Athlete profile, pass history, balance dues, turnstile check-ins, administrative corrections |
| 12 | Global Memberships | `/super-admin/memberships` | `MemberController@memberships` | `Booking`, `Gym`, `User`, `Package` | Cross-facility pass registry, financial contract terms, start/expiry dates, payment balances |
| 13 | Gym Packages | `/super-admin/packages` | `PackageController@index` | `Package`, `Gym`, `Booking` | Catalog tier price manager with active subscriber counts and contract protection |

---

### Group C: SaaS Management

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 14 | SaaS Dashboard | `/super-admin/saas` | `SaasSubscriptionController@dashboard` | `SaasSubscription`, `SaasPlan`, `SaasInvoice` | FitForge B2B MRR, ARR, active licenses, conversion rates, and churn metrics |
| 15 | SaaS Plans | `/super-admin/saas/plans` | `SaasPlanController@index` | `SaasPlan` | Multi-interval pricing (monthly, quarterly, yearly), setup fees, member/staff limits, feature flags |
| 16 | Create / Edit SaaS Plan | `POST /super-admin/saas/plans` | `SaasPlanController@store`, `update` | `SaasPlan` | Plan provisioning modal with currency and storage quotas |
| 17 | Subscription Contracts | `/super-admin/saas/subscriptions` | `SaasSubscriptionController@index` | `SaasSubscription`, `Gym`, `SaasPlan` | B2B tenant subscription contracts, renewal dates, auto-billing status |
| 18 | Plan Assignments | `/super-admin/saas/assignments` | `SaasSubscriptionController@index` | `SaasSubscription`, `Gym` | Manual assignment or upgrade of gym SaaS licensing |
| 19 | Trial Management | `/super-admin/saas/trials` | `SaasSubscriptionController@index` | `SaasSubscription`, `Gym` | Trial expiration tracking and 1-click 14-day trial extensions |
| 20 | Feature Entitlements | `/super-admin/saas/entitlements` | `SaasPlanController@entitlements` | `SaasPlan` | Visual matrix of features enabled per tier (AI, Custom Domain, Kiosk, API) |

---

### Group D: Finance Management

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 21 | Financial Dashboard | `/super-admin/finance` | `SaasBillingController@dashboard` | `SaasPayment`, `SaasInvoice` | B2B FitForge revenue collections, outstanding receivables, and payment health |
| 22 | All SaaS Payments | `/super-admin/finance/payments` | `SaasBillingController@payments` | `SaasPayment`, `Gym` | B2B payment transactions with manual bank transfer verification |
| 23 | Manual Payment Entry | `POST /super-admin/finance/payments` | `SaasBillingController@recordPayment` | `SaasPayment`, `SaasSubscription` | Direct wire transfer verification and automated subscription extension |
| 24 | Overdue Payments | `/super-admin/finance/overdue` | `SaasBillingController@overdue` | `SaasInvoice`, `Gym` | Past-due invoice tracker with dunning days and outstanding balances |
| 25 | Invoices & Receipts | `/super-admin/finance/invoices` | `SaasBillingController@invoices` | `SaasInvoice`, `Gym` | Formal tax-compliant B2B SaaS invoice repository |
| 26 | Refund Management | `/super-admin/finance/refunds` | `SaasBillingController@refunds` | `SaasPayment`, `Gym` | FitForge B2B refund records and credit notes |
| 27 | Revenue Reports | `/super-admin/finance/reports` | `SaasBillingController@reports` | `SaasPayment`, `SaasInvoice` | Monthly/annual gross receipts and tax collection breakdown |

---

### Group E: Central Data Management

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 28 | Global Data Explorer | `/super-admin/data/explorer` | `DataExplorerController@index` | `Gym`, `User`, `Package`, `SaasInvoice` | Universal multi-model search across gyms, athletes, staff, packages, and invoices |
| 29 | Data Export Center | `/super-admin/data/export` | `DataExplorerController@exportView` | `Gym`, `User`, `AuditLog`, `SaasInvoice` | Audited export workstation with statutory compliance notices |
| 30 | Stream Gyms CSV | `GET /super-admin/data/export/gyms` | `DataExplorerController@exportGymsCsv` | `Gym` | Memory-safe chunked streaming CSV download of all tenant facilities |
| 31 | Stream Audit Logs CSV | `GET /super-admin/data/export/audit-logs` | `DataExplorerController@exportAuditLogsCsv` | `AuditLog` | Chunked streaming CSV export of immutable audit trail |
| 32 | Archived Records | `/super-admin/data/archived` | `DataExplorerController@archived` | `Gym`, `User`, `Package` | Suspended facilities, deactivated user records, and inactive catalog packages |
| 33 | Data Retention & Deletion | `/super-admin/data/retention` | `DataExplorerController@retention` | `User`, `AuditLog` | GDPR privacy compliance workbench and dormant account review queue |

---

### Group F: Platform Management

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 34 | Global Exercise Library | `/super-admin/platform/exercises` | `ExerciseController@index` | `Exercise` | Master movement library (`gym_id IS NULL`), muscle group filters, demo URLs |
| 35 | Create / Edit Exercise | `POST /super-admin/platform/exercises` | `ExerciseController@store`, `update` | `Exercise` | Standardized exercise catalog maintenance |
| 36 | Feature Flags & Switches | `/super-admin/platform/feature-flags` | `PlatformSettingController@featureFlags` | Cache `platform_feature_flags` | Runtime emergency kill-switches (WebRTC, Financial Shield, AI Engine) |
| 37 | Platform Broadcasts | `/super-admin/platform/announcements` | `PlatformSettingController@announcements` | Cache `platform_broadcast_announcement` | System-wide emergency banners with severity colors (info, warning, critical, maintenance) |
| 38 | AI Management | `/super-admin/platform/ai` | `PlatformSettingController@aiManagement` | Cache `platform_ai_config` | Provider selection (Gemini, OpenAI), monthly token budget, consumption telemetry |
| 39 | Notification Templates | `/super-admin/platform/notifications` | `PlatformSettingController@notifications` | Cache `platform_notification_templates` | Automated email/SMS templates with merge tags (`{{name}}`, `{{gym_name}}`, `{{amount}}`) |
| 40 | Domain Management | `/super-admin/platform/domains` | `PlatformSettingController@domains` | `Gym` | Wildcard subdomain status (`{slug}.fitforge.com`), vanity domain tracking, SSL health |
| 41 | Branding Management | `/super-admin/platform/branding` | `PlatformSettingController@branding` | Cache `platform_branding` | Platform-wide white-label tokens, primary palette, and footer byline |
| 42 | Integrations & APIs | `/super-admin/platform/integrations` | `PlatformSettingController@integrations` | Cache `platform_integrations` | Stripe, Razorpay, Resend SMTP, Twilio SMS, and Cloudflare Turnstile switches |

---

### Group G: Customer Operations

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 43 | Support Tickets Inbox | `/super-admin/customer/tickets` | `SupportTicketController@index` | `SupportTicket`, `Gym`, `User` | Multi-agent customer support desk, priority filters (critical, high, medium, low) |
| 44 | Support Conversation Thread | `/super-admin/customer/tickets/{ticket}` | `SupportTicketController@show` | `SupportTicket`, `SupportTicketReply` | Full conversation history, private internal staff notes, status transitions |
| 45 | Post Support Reply | `POST /super-admin/customer/tickets/{ticket}/reply` | `SupportTicketController@reply` | `SupportTicketReply` | Customer response dispatcher or internal note logger |
| 46 | Customer Communication | `/super-admin/customer/communication` | `SupportTicketController@communication` | `Gym` | Direct contact directory to verified gym proprietors |
| 47 | Complaints & Disputes | `/super-admin/customer/disputes` | `SupportTicketController@disputes` | `SupportTicket`, `Gym` | Escalated customer grievances and billing dispute mediation queue |
| 48 | Support Analytics | `/super-admin/customer/analytics` | `SupportTicketController@analytics` | `SupportTicket` | Average resolution hours, SLA compliance rates, and inquiry categorization |

---

### Group H: Security & System

| # | Screen / Workspace | Route / Endpoint | Backend Controller & Method | Database Entities | Key Capabilities |
|---|-------------------|------------------|-----------------------------|-------------------|------------------|
| 49 | Platform Administrators | `/super-admin/security/administrators` | `SecurityAuditController@administrators` | `User` | Platform Super Admin directory, new admin provisioning, self-protection guards |
| 50 | Roles & Permissions | `/super-admin/security/roles` | `SecurityAuditController@roles` | `Role`, `Permission` | Spatie RBAC registry showing platform vs tenant team-scoped capabilities |
| 51 | Login History | `/super-admin/security/logins` | `SecurityAuditController@logins` | `sessions`, `User` | Active HTTP session explorer, client IP addresses, and user-agent forensics |
| 52 | Security Monitoring | `/super-admin/security/monitoring` | `SecurityAuditController@monitoring` | Cache / Telemetry | Security posture rating, brute-force mitigation rate, TLS status |
| 53 | Global Audit Logs | `/super-admin/security/audit-logs` | `SecurityAuditController@auditLogs` | `AuditLog`, `User`, `Gym` | Immutable forensic audit trail across all tenants with actor and impersonation details |
| 54 | Backup & Disaster Recovery | `/super-admin/security/backups` | `SecurityAuditController@backups` | Snapshot Registry | Point-in-time recovery archives, SHA-256 integrity verification, cloud backup policy |
| 55 | System Health | `/super-admin/security/health` | `SecurityAuditController@health` | Server Telemetry | PHP version, Laravel version, database connection vitality, disk allocations, memory heap |
| 56 | Platform Security Settings | `/super-admin/security/settings` | `SecurityAuditController@settings` | Cache `platform_security_settings` | Platform-wide MFA enforcement, session lifetimes, brute-force lockout thresholds |
