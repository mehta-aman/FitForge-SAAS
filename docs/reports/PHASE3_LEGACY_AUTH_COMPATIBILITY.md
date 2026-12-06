# FITFORGE ARCHITECTURE SPECIFICATION
## Phase 3 — Legacy Authentication Compatibility & Transparent Password Upgrade Bridge

- **Document ID:** `FITFORGE-ARCH-P3-005`
- **Module:** `Core/Identity`
- **Status:** Architecture Proposal / Ready for Implementation Authorization
- **Target Framework:** Laravel 13 (PHP 8.4) + Custom EloquentUserProvider

---

## 1. Context & Legacy Password Findings

During Phase 0 discovery, the authentication mechanisms across both legacy systems were audited:

### Codebase A (`gym/include/security.php`):
- Uses `verify_and_rehash_password($password, $stored_hash, $user_id, $dbh, $table)`:
  1. Primary check: `password_verify($password, $stored_hash)` (modern standard Bcrypt).
  2. Legacy fallback: `strlen($stored_hash) === 32 && hash_equals(md5($password), $stored_hash)`.
  3. When matched via MD5, it executes an immediate live upgrade:
     `$new_hash = password_hash($password, PASSWORD_DEFAULT);`
     `UPDATE $table SET password = :new_hash WHERE id = :id`.

### Codebase B (`fitforge` Laravel):
- Uses standard Laravel Bcrypt hashes produced by `Illuminate\Support\Facades\Hash::make()`.

### The Migration Problem:
When legacy member accounts and staff accounts from Codebase A are migrated into FitForge's new `users` table, thousands of legacy accounts will possess 32-character hexadecimal MD5 hashes. If standard Laravel authentication is used, every single legacy user will be locked out and forced through a password reset flow.

---

## 2. The Zero-Lockout Seamless Upgrade Architecture

FitForge provides a custom `LegacyHashUserProvider` that intercepts credential validation. It maintains 100% backward compatibility with legacy MD5 passwords, validates them securely using constant-time comparison, and **transparently upgrades them to Bcrypt (or Argon2id) on the user's very first successful login**.

```mermaid
sequenceDiagram
    autonumber
    actor User as Legacy Member / Staff
    participant Auth as Laravel Auth / Guard
    participant Prov as LegacyHashUserProvider
    participant DB as fitforge_dev Database

    User->>Auth: POST /login { email: "member@example.com", password: "secretPassword" }
    Auth->>Prov: validateCredentials(User, credentials)
    Prov->>Prov: Step 1: Hash::check(password, user->password)
    
    alt Bcrypt Hash Matches
        Prov-->>Auth: return true (Standard Login)
    else Password Check Failed
        Prov->>Prov: Step 2: Check if hash is 32-char hex MD5
        alt Regex Matches ^[a-f0-9]{32}$
            Prov->>Prov: Step 3: hash_equals(md5(password), strtolower(user->password))
            alt MD5 Matches
                Note over Prov,DB: Transparent Security Upgrade!
                Prov->>Prov: Hash::make(password)
                Prov->>DB: UPDATE users SET password = :new_bcrypt_hash WHERE id = :id
                Prov->>DB: INSERT INTO audit_logs (action: 'auth.legacy_hash_upgraded')
                Prov-->>Auth: return true (Authenticated & Upgraded)
            else MD5 Mismatch
                Prov-->>Auth: return false (Bad Password)
            end
        else Not an MD5 Hash
            Prov-->>Auth: return false (Bad Password)
        end
    end
```

---

## 3. Technical Specification: `LegacyHashUserProvider`

```php
namespace App\Core\Identity\Auth;

use Illuminate\Auth\EloquentUserProvider;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use App\Modules\Platform\Models\AuditLog;
use App\Core\Tenancy\TenantContext;

class LegacyHashUserProvider extends EloquentUserProvider
{
    /**
     * Validate a user's credentials against the provided plain-text password.
     */
    public function validateCredentials(Authenticatable $user, array $credentials): bool
    {
        $plain = $credentials['password'];
        $storedHash = $user->getAuthPassword();

        // 1. Primary check: Standard Laravel Hash (Bcrypt / Argon2)
        if (Hash::check($plain, $storedHash)) {
            // Check if modern rehash is needed (e.g. higher cost factor)
            if (Hash::needsRehash($storedHash)) {
                $user->forceFill([
                    'password' => Hash::make($plain),
                ])->save();
            }
            return true;
        }

        // 2. Secondary check: Legacy Raw MD5 Hash (32 hexadecimal characters)
        if (is_string($storedHash) && preg_match('/^[a-f0-9]{32}$/i', $storedHash)) {
            $inputMd5 = md5($plain);

            if (hash_equals(strtolower($storedHash), strtolower($inputMd5))) {
                // MATCHED! Transparently upgrade password to modern Bcrypt immediately
                $user->forceFill([
                    'password' => Hash::make($plain),
                ])->save();

                // Record security audit log
                AuditLog::create([
                    'gym_id' => app(TenantContext::class)->id(),
                    'user_id' => $user->getAuthIdentifier(),
                    'action' => 'auth.legacy_md5_upgraded',
                    'entity_type' => get_class($user),
                    'entity_id' => $user->getAuthIdentifier(),
                    'old_values' => ['hash_format' => 'raw_md5'],
                    'new_values' => ['hash_format' => 'bcrypt'],
                    'ip_address' => request()->ip(),
                    'user_agent' => request()->userAgent(),
                ]);

                Log::info("Legacy MD5 password transparently upgraded to Bcrypt for User ID {$user->getAuthIdentifier()}");

                return true;
            }
        }

        return false;
    }
}
```

---

## 4. Integration into Laravel Authentication (`config/auth.php`)

To activate the custom provider without modifying Laravel core:

### Step 1: Register Custom User Provider in `AppServiceProvider`:
```php
namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Auth;
use App\Core\Identity\Auth\LegacyHashUserProvider;
use App\Models\User;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Auth::provider('legacy_eloquent', function ($app, array $config) {
            return new LegacyHashUserProvider($app['hash'], $config['model']);
        });
    }
}
```

### Step 2: Configure Provider in `config/auth.php`:
```php
'providers' => [
    'users' => [
        'driver' => 'legacy_eloquent',
        'model' => App\Models\User::class,
    ],
],
```

---

## 5. Security & Migration Guarantees

1. **Constant-Time Comparison:** The use of `hash_equals()` eliminates side-channel timing attack vectors on MD5 strings.
2. **Immediate Invalidation:** Once a legacy user authenticates once, the MD5 hash is completely eradicated from the database. A subsequent compromise of the database dump will only yield modern Bcrypt hashes.
3. **Audit Trail:** Every upgrade event is logged to `audit_logs` with the user's IP and timestamp, providing full compliance traceability.
4. **Zero Lockout Experience:** Existing members and coaches from Codebase A can log in to FitForge using their existing passwords on day 1 with zero manual intervention.
