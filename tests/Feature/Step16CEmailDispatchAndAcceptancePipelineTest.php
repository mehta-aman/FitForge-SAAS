<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\EmployeeProfile;
use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use App\Notifications\StaffInvitationNotification;
use App\Services\InvitationTokenService;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class Step16CEmailDispatchAndAcceptancePipelineTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gym;
    private User $owner;
    private User $manager;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Gym and Owner
        $this->owner = User::factory()->create([
            'email' => 'owner@metrofitness.com',
            'name' => 'John Owner',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_owner',
        ]);

        $this->gym = Gym::create([
            'name' => 'Metro Fitness Center',
            'slug' => 'metro-fitness',
            'owner_id' => $this->owner->id,
            'status' => 'active',
        ]);

        // 2. Manager
        $this->manager = User::factory()->create([
            'email' => 'manager@metrofitness.com',
            'name' => 'Mary Manager',
            'status' => 'active',
            'approval_status' => 'approved',
            'role' => 'gym_manager',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $this->manager->id,
            'role' => 'manager',
            'status' => 'approved',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    // =========================================================================
    // SECTION 1: QUEUED NOTIFICATIONS & AFTER-COMMIT BEHAVIOR
    // =========================================================================

    /**
     * Test 1.1: StaffInvitationNotification implements ShouldQueue and afterCommit.
     */
    public function test_staff_invitation_notification_implements_should_queue_and_after_commit(): void
    {
        $dummyInvite = FacilityInvitation::make([
            'uuid' => 'test-uuid',
            'email' => 'test@example.com',
            'role' => 'trainer',
        ]);

        $notification = new StaffInvitationNotification($dummyInvite, str_repeat('a', 64));

        $this->assertInstanceOf(ShouldQueue::class, $notification);
        $this->assertInstanceOf(ShouldBeEncrypted::class, $notification);
        $this->assertTrue($notification->afterCommit);
        $this->assertSame(['mail'], $notification->via(new User()));
    }

    /**
     * Test 1.2: Serialized queue payload encrypts plaintext invitation token.
     * Plaintext token must NEVER appear in the raw queue payload JSON.
     */
    public function test_serialized_queue_payload_encrypts_plaintext_token(): void
    {
        $syntheticToken = 'SYNTHETIC_PLAINTEXT_TOKEN_' . bin2hex(random_bytes(16));

        $invitation = FacilityInvitation::create([
            'uuid' => 'test-enc-uuid-1',
            'gym_id' => $this->gym->id,
            'email' => 'encrypted.queue@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', $syntheticToken),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $notification = new StaffInvitationNotification($invitation, $syntheticToken);
        $job = new SendQueuedNotifications(collect([$invitation->email]), $notification);

        // Build actual Laravel queue object payload using queue connection
        $queue = app('queue');
        $connection = $queue->connection('sync');
        $reflection = new \ReflectionClass($connection);
        $method = $reflection->getMethod('createObjectPayload');
        $method->setAccessible(true);
        $payload = $method->invoke($connection, $job, 'default');

        $payloadJson = json_encode($payload);

        // 1. Plaintext token MUST NOT appear anywhere in the raw queue payload JSON
        $this->assertStringNotContainsString($syntheticToken, $payloadJson);

        // 2. Job marked shouldBeEncrypted
        $this->assertTrue($job->shouldBeEncrypted);

        // 3. Worker can decrypt ciphertext and recover exact synthetic token
        $encrypter = app('encrypter');
        $decryptedCommand = unserialize($encrypter->decrypt($payload['data']['command']));
        $this->assertSame($syntheticToken, $decryptedCommand->notification->plainTextToken);
        $this->assertSame($invitation->id, $decryptedCommand->notification->invitation->id);
    }

    /**
     * Test 1.3: Failed-job persistence does NOT expose plaintext token.
     */
    public function test_failed_jobs_persistence_encrypts_plaintext_token(): void
    {
        $syntheticToken = 'FAILED_JOB_SYNTHETIC_TOKEN_' . bin2hex(random_bytes(16));

        $invitation = FacilityInvitation::create([
            'uuid' => 'test-enc-uuid-2',
            'gym_id' => $this->gym->id,
            'email' => 'failed.job@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', $syntheticToken),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $notification = new StaffInvitationNotification($invitation, $syntheticToken);
        $job = new SendQueuedNotifications(collect([$invitation->email]), $notification);

        $queue = app('queue');
        $connection = $queue->connection('sync');
        $reflection = new \ReflectionClass($connection);
        $method = $reflection->getMethod('createObjectPayload');
        $method->setAccessible(true);
        $payload = $method->invoke($connection, $job, 'default');
        if (!isset($payload['uuid'])) {
            $payload['uuid'] = (string) \Illuminate\Support\Str::uuid();
        }

        // Configure failer to use test connection
        config(['queue.failed.database' => config('database.default')]);

        // Simulate Laravel logging a failed job to database storage
        $failer = app('queue.failer');
        $failedJobId = $failer->log(
            'database',
            'default',
            json_encode($payload),
            new \RuntimeException('Simulated SMTP Transport Failure')
        );

        $this->assertNotNull($failedJobId);

        // Read raw failed_jobs record from database
        $failedRecord = DB::table('failed_jobs')->where('uuid', $failedJobId)->first()
            ?? DB::table('failed_jobs')->where('id', $failedJobId)->first();
        $this->assertNotNull($failedRecord);

        // Plaintext token must NEVER appear in failed_jobs.payload
        $this->assertStringNotContainsString($syntheticToken, $failedRecord->payload);

        // Payload in failed_jobs is still decryptable by Laravel encrypter
        $decodedPayload = json_decode($failedRecord->payload, true);
        $decryptedCommand = unserialize(app('encrypter')->decrypt($decodedPayload['data']['command']));
        $this->assertSame($syntheticToken, $decryptedCommand->notification->plainTextToken);
    }

    /**
     * Test 1.4: Queue retries preserve token confidentiality across multiple serialization cycles.
     */
    public function test_queue_retry_preserves_token_confidentiality(): void
    {
        $syntheticToken = 'RETRY_SYNTHETIC_TOKEN_' . bin2hex(random_bytes(16));

        $invitation = FacilityInvitation::create([
            'uuid' => 'test-enc-uuid-3',
            'gym_id' => $this->gym->id,
            'email' => 'retry.job@example.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', $syntheticToken),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $notification = new StaffInvitationNotification($invitation, $syntheticToken);
        $job = new SendQueuedNotifications(collect([$invitation->email]), $notification);

        $queue = app('queue');
        $connection = $queue->connection('sync');
        $reflection = new \ReflectionClass($connection);
        $method = $reflection->getMethod('createObjectPayload');
        $method->setAccessible(true);

        // First queue cycle
        $payload1 = $method->invoke($connection, $job, 'default');
        $this->assertStringNotContainsString($syntheticToken, json_encode($payload1));

        // Worker deserializes and retries (re-creates payload for next attempt)
        $decryptedJob = unserialize(app('encrypter')->decrypt($payload1['data']['command']));
        $payload2 = $method->invoke($connection, $decryptedJob, 'default');

        // Second queue cycle (retry) must also remain completely encrypted
        $this->assertStringNotContainsString($syntheticToken, json_encode($payload2));
        $reDecrypted = unserialize(app('encrypter')->decrypt($payload2['data']['command']));
        $this->assertSame($syntheticToken, $reDecrypted->notification->plainTextToken);
    }

    /**
     * Test 1.2: Creating an invitation dispatches queued notification to candidate email.
     */
    public function test_create_invitation_dispatches_notification(): void
    {
        Notification::fake();

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'coach.alex@example.com',
            role: 'trainer'
        );

        Notification::assertSentOnDemand(
            StaffInvitationNotification::class,
            function (StaffInvitationNotification $notification, array $channels, object $notifiable) use ($result) {
                $this->assertContains('mail', $channels);
                $this->assertSame('coach.alex@example.com', $notifiable->routes['mail']);
                $this->assertSame($result['invitation']->id, $notification->invitation->id);
                $this->assertSame($result['plainTextToken'], $notification->plainTextToken);

                // Verify mail representation content
                $mailMessage = $notification->toMail($notifiable);
                $this->assertStringContainsString('Metro Fitness Center', $mailMessage->subject);
                $this->assertStringContainsString('Trainer', $mailMessage->introLines[0]);
                $this->assertStringContainsString('/invitations/' . $result['plainTextToken'], $mailMessage->actionUrl);
                return true;
            }
        );
    }

    /**
     * Test 1.3: Rotating and resending invitation dispatches fresh notification with new token.
     */
    public function test_resending_invitation_dispatches_fresh_notification(): void
    {
        Notification::fake();

        $createResult = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'resend.candidate@example.com',
            role: 'floor_staff'
        );

        $resendResult = InvitationTokenService::rotateAndResendToken(
            invitation: $createResult['invitation'],
            resender: $this->owner
        );

        Notification::assertSentOnDemand(
            StaffInvitationNotification::class,
            function (StaffInvitationNotification $notification, array $channels, object $notifiable) use ($resendResult) {
                return $notification->plainTextToken === $resendResult['plainTextToken'];
            }
        );
    }

    // =========================================================================
    // SECTION 2: STRICTLY READ-ONLY GET /invitations/{token}
    // =========================================================================

    /**
     * Test 2.1: GET endpoint renders invitation details and applies security headers.
     */
    public function test_get_invitation_renders_details_and_security_headers(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'read.only@example.com',
            role: 'trainer'
        );

        $response = $this->getJson("/invitations/{$result['plainTextToken']}");

        $response->assertStatus(200);
        $response->assertHeader('Referrer-Policy', 'no-referrer');
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-cache', (string) $response->headers->get('Cache-Control'));
        $response->assertHeader('Pragma', 'no-cache');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');

        $response->assertJson([
            'success' => true,
            'invitation' => [
                'email' => 'read.only@example.com',
                'role' => 'trainer',
                'gym_name' => 'Metro Fitness Center',
                'inviter_name' => 'John Owner',
            ],
            'user_exists' => false,
            'is_authenticated' => false,
        ]);
    }

    /**
     * Test 2.2: GET endpoint is strictly read-only and never mutates database state.
     */
    public function test_get_invitation_never_mutates_database_state(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'scanner.target@example.com',
            role: 'trainer'
        );

        $initialInvitation = $result['invitation']->fresh();
        $this->assertSame('pending', $initialInvitation->status);
        $this->assertNull($initialInvitation->accepted_at);

        // Simulate automated email security scanner executing prefetch GET
        $this->withHeaders([
            'Purpose' => 'prefetch',
            'Sec-Purpose' => 'prefetch',
            'User-Agent' => 'Microsoft Office/16.0 (SafeLinks Extended Sandbox)',
        ])->get("/invitations/{$result['plainTextToken']}");

        $afterScanInvitation = $result['invitation']->fresh();
        $this->assertSame('pending', $afterScanInvitation->status);
        $this->assertNull($afterScanInvitation->accepted_at);
        $this->assertDatabaseMissing('users', ['email' => 'scanner.target@example.com']);
        $this->assertDatabaseMissing('gym_user', ['user_id' => 999999]);
        $this->assertSame(1, DB::table('gym_user')->where('gym_id', $this->gym->id)->count());
    }

    /**
     * Test 2.3: GET on invalid token returns 404.
     */
    public function test_get_invitation_with_invalid_token_returns_404(): void
    {
        $bogusToken = str_repeat('f', 64);
        $response = $this->getJson("/invitations/{$bogusToken}");
        $response->assertStatus(404);
    }

    /**
     * Test 2.4: GET on expired invitation safely commits expiry and returns 410 Gone.
     */
    public function test_get_invitation_when_expired_commits_status_and_returns_410(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-20 10:00:00'));

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'will.expire@example.com',
            role: 'trainer'
        );

        // Advance 73 hours past expiration
        Carbon::setTestNow(Carbon::parse('2026-11-23 11:00:01'));

        $response = $this->getJson("/invitations/{$result['plainTextToken']}");

        $response->assertStatus(410);
        $response->assertJson([
            'success' => false,
            'message' => 'This invitation has expired.',
        ]);

        // Verify status was persisted as expired in DB
        $this->assertDatabaseHas('facility_invitations', [
            'id' => $result['invitation']->id,
            'status' => 'expired',
        ]);

        Carbon::setTestNow();
    }

    /**
     * Test 2.5: GET on already accepted invitation returns 409 Conflict.
     */
    public function test_get_invitation_when_already_accepted_returns_409(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'accepted.prior@example.com',
            role: 'trainer'
        );

        $result['invitation']->update(['status' => 'accepted', 'accepted_at' => now()]);

        $response = $this->getJson("/invitations/{$result['plainTextToken']}");
        $response->assertStatus(409);
        $response->assertJson([
            'success' => false,
            'message' => 'This invitation has already been accepted.',
        ]);
    }

    /**
     * Test 2.6: GET on revoked or declined invitation returns 410 Gone.
     */
    public function test_get_invitation_when_revoked_returns_410(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'revoked.prior@example.com',
            role: 'trainer'
        );

        InvitationTokenService::revokeInvitation($result['invitation'], $this->owner);

        $response = $this->getJson("/invitations/{$result['plainTextToken']}");
        $response->assertStatus(410);
        $response->assertJson([
            'success' => false,
            'message' => 'This invitation has been revoked.',
        ]);
    }

    // =========================================================================
    // SECTION 3: CSRF-PROTECTED POST /invitations/{token}/decline
    // =========================================================================

    /**
     * Test 3.1: Explicitly declining invitation transitions status to rejected.
     */
    public function test_decline_invitation_transitions_to_rejected_and_logs_audit(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'declining.user@example.com',
            role: 'trainer'
        );

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/decline");

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'message' => 'Invitation declined successfully.',
        ]);

        $this->assertDatabaseHas('facility_invitations', [
            'id' => $result['invitation']->id,
            'status' => 'rejected',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.declined',
            'gym_id' => $this->gym->id,
            'entity_id' => $result['invitation']->id,
        ]);

        // Subsequent accept attempt must fail with 410
        $acceptResponse = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'Should Fail',
            'password' => 'Password@123456',
            'password_confirmation' => 'Password@123456',
        ]);
        $acceptResponse->assertStatus(410);
    }

    // =========================================================================
    // SECTION 4: ATOMIC DUAL-IDENTITY ACCEPTANCE PIPELINE
    // =========================================================================

    /**
     * Test 4.1: New user registration acceptance provisions restricted Under Review account.
     */
    public function test_new_user_registration_acceptance_pipeline(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'new.staff@example.com',
            role: 'trainer'
        );

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'Alice Coach',
            'password' => 'SecureP@ss123456',
            'password_confirmation' => 'SecureP@ss123456',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'message' => 'Invitation accepted. Your application is under review.',
            'redirect' => route('application.under-review'),
        ]);

        // 1. User created with derived canonical email and pending global approval
        $newUser = User::where('email', 'new.staff@example.com')->first();
        $this->assertNotNull($newUser);
        $this->assertSame('Alice Coach', $newUser->name);
        $this->assertSame('active', $newUser->status);
        $this->assertSame('pending', $newUser->approval_status); // Restricted Under Review
        $this->assertTrue(Hash::check('SecureP@ss123456', $newUser->password));

        // 2. gym_user pivot record created with pending facility membership
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $newUser->id,
            'role' => 'trainer',
            'status' => 'pending', // Facility membership pending
        ]);

        // 3. EmployeeProfile created
        $this->assertDatabaseHas('employee_profiles', [
            'gym_id' => $this->gym->id,
            'user_id' => $newUser->id,
            'job_title' => 'Trainer',
        ]);

        // 4. Invitation marked accepted
        $this->assertDatabaseHas('facility_invitations', [
            'id' => $result['invitation']->id,
            'status' => 'accepted',
            'accepted_by_user_id' => $newUser->id,
        ]);

        // 5. User is logged in to session
        $this->assertTrue(Auth::check());
        $this->assertSame($newUser->id, Auth::id());
        $this->assertSame($this->gym->id, session('active_gym_id'));

        // 6. Audit log recorded
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'staff.invitation.accepted',
            'gym_id' => $this->gym->id,
            'entity_id' => $result['invitation']->id,
        ]);
    }

    /**
     * Test 4.2: Acceptance derives email strictly from invitation, ignoring tampered input payload.
     */
    public function test_acceptance_ignores_tampered_email_in_payload(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'real.invitee@example.com',
            role: 'trainer'
        );

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'Tampering Attacker',
            'email' => 'victim@example.com', // Injected payload email
            'password' => 'SecureP@ss123456',
            'password_confirmation' => 'SecureP@ss123456',
        ]);

        $response->assertStatus(200);

        // Account must be created strictly with the invitation's canonical email
        $this->assertDatabaseHas('users', ['email' => 'real.invitee@example.com']);
        $this->assertDatabaseMissing('users', ['email' => 'victim@example.com']);
    }

    /**
     * Test 4.3: Existing approved user (authenticated) accepts invitation.
     * Preserves global approval and grants facility access.
     */
    public function test_existing_approved_user_acceptance_preserves_global_approval(): void
    {
        $existingUser = User::factory()->create([
            'email' => 'existing.trainer@example.com',
            'name' => 'Bob Experienced',
            'status' => 'active',
            'approval_status' => 'approved', // Pre-approved global account
        ]);

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'existing.trainer@example.com',
            role: 'trainer'
        );

        $response = $this->actingAs($existingUser)
            ->postJson("/invitations/{$result['plainTextToken']}/accept");

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'redirect' => route('dashboard'),
        ]);

        // Global status MUST NOT change
        $freshUser = $existingUser->fresh();
        $this->assertSame('approved', $freshUser->approval_status);
        $this->assertSame('active', $freshUser->status);

        // gym_user is approved because user was pre-approved globally and explicitly invited by owner
        $this->assertDatabaseHas('gym_user', [
            'gym_id' => $this->gym->id,
            'user_id' => $existingUser->id,
            'role' => 'trainer',
            'status' => 'approved',
        ]);
    }

    /**
     * Test 4.4: Existing user accepts by logging in with password.
     */
    public function test_existing_unauthenticated_user_accepts_with_valid_password(): void
    {
        $existingUser = User::factory()->create([
            'email' => 'login.first@example.com',
            'password' => Hash::make('MySecretPassword@123'),
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'login.first@example.com',
            role: 'floor_staff'
        );

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'password' => 'MySecretPassword@123',
        ]);

        $response->assertStatus(200);
        $this->assertTrue(Auth::check());
        $this->assertSame($existingUser->id, Auth::id());
    }

    /**
     * Test 4.5: Existing user acceptance fails if password is incorrect.
     */
    public function test_existing_user_acceptance_fails_with_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'wrong.pass@example.com',
            'password' => Hash::make('CorrectPassword@123'),
        ]);

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'wrong.pass@example.com',
            role: 'trainer'
        );

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'password' => 'WrongPassword@999',
        ]);

        $response->assertStatus(422);
        $this->assertFalse(Auth::check());
    }

    /**
     * Test 4.6: Email Substitution Defense (THREAT-1.6-06).
     * Logged-in user B attempts to accept invitation sent to user A.
     */
    public function test_email_substitution_is_rejected_with_403(): void
    {
        $userB = User::factory()->create([
            'email' => 'userb@example.com',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'usera@example.com',
            role: 'trainer'
        );

        // User B attempts to accept User A's invite
        $response = $this->actingAs($userB)
            ->postJson("/invitations/{$result['plainTextToken']}/accept");

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'The authenticated account email does not match the invitation email address.',
        ]);

        // Invitation remains pending
        $this->assertSame('pending', $result['invitation']->fresh()->status);
    }

    /**
     * Test 4.7: Replay Prevention (THREAT-1.6-05).
     * Once accepted, subsequent acceptance requests return 409 Conflict.
     */
    public function test_invitation_cannot_be_accepted_twice(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'single.use@example.com',
            role: 'trainer'
        );

        // First acceptance succeeds
        $res1 = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'First Accept',
            'password' => 'SecurePass@123456',
            'password_confirmation' => 'SecurePass@123456',
        ]);
        $res1->assertStatus(200);

        // Second acceptance attempt encounters terminal state
        $res2 = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'Second Accept',
            'password' => 'SecurePass@123456',
            'password_confirmation' => 'SecurePass@123456',
        ]);
        $res2->assertStatus(409);
        $res2->assertJson([
            'success' => false,
            'message' => 'This invitation has already been accepted.',
        ]);
    }

    /**
     * Test 4.8: Suspended Facility Guard (THREAT-1.6-11).
     * Attempting to accept invitation into an inactive gym returns 403.
     */
    public function test_cannot_accept_invitation_into_inactive_gym(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'inactive.gym.target@example.com',
            role: 'trainer'
        );

        // Gym becomes suspended
        $this->gym->update(['status' => 'suspended']);

        $response = $this->postJson("/invitations/{$result['plainTextToken']}/accept", [
            'name' => 'Target',
            'password' => 'SecurePass@123456',
            'password_confirmation' => 'SecurePass@123456',
        ]);

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'This facility is currently inactive.',
        ]);
    }

    // =========================================================================
    // SECTION 5: APPLICATION UNDER REVIEW SCREEN & OPERATIONAL SHIELDING
    // =========================================================================

    /**
     * Test 5.1: Authenticated pending staff can access /application-under-review.
     */
    public function test_pending_staff_can_access_application_under_review_screen(): void
    {
        $pendingStaff = User::factory()->create([
            'email' => 'pending.staff@example.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $pendingStaff->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($pendingStaff)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->getJson('/application-under-review');

        $response->assertStatus(200);
        $response->assertJson([
            'user' => [
                'email' => 'pending.staff@example.com',
                'global_approval_status' => 'pending',
            ],
            'facility' => [
                'name' => 'Metro Fitness Center',
                'membership_status' => 'pending',
            ],
        ]);
    }

    /**
     * Test 5.2: Pending staff attempting to access operational APIs is rejected with 403.
     */
    public function test_pending_staff_is_blocked_from_operational_apis(): void
    {
        $pendingStaff = User::factory()->create([
            'email' => 'pending.api@example.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $pendingStaff->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Attempting to access operational API
        $response = $this->actingAs($pendingStaff)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/switch', [
                'gym_id' => $this->gym->id,
            ]);

        $response->assertStatus(403);
    }

    /**
     * Test 5.3: Pending staff attempting to access web dashboard is redirected to /application-under-review.
     */
    public function test_pending_staff_is_redirected_from_dashboard_to_application_under_review(): void
    {
        $pendingStaff = User::factory()->create([
            'email' => 'pending.web@example.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $pendingStaff->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $response = $this->actingAs($pendingStaff)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->get('/dashboard');

        $response->assertRedirect(route('application.under-review'));
    }

    /**
     * Test 5.4: User currentRole() returns null for pending staff.
     */
    public function test_user_current_role_returns_null_when_membership_or_account_is_pending(): void
    {
        $pendingStaff = User::factory()->create([
            'email' => 'check.role@example.com',
            'status' => 'active',
            'approval_status' => 'pending',
            'role' => 'trainer',
        ]);

        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $pendingStaff->id,
            'role' => 'trainer',
            'status' => 'pending',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        session(['active_gym_id' => $this->gym->id]);
        $this->assertNull($pendingStaff->currentRole());
    }

    /**
     * Test 5.5: Facility owner cannot override global approval.
     * Even if gym_user.status is approved, pending global account status denies operational access.
     */
    public function test_facility_approval_without_global_approval_denies_operational_access(): void
    {
        $staffUser = User::factory()->create([
            'email' => 'partial.approval@example.com',
            'status' => 'active',
            'approval_status' => 'pending', // Global platform approval pending
            'role' => 'trainer',
        ]);

        // Facility owner approved facility membership
        DB::table('gym_user')->insert([
            'gym_id' => $this->gym->id,
            'user_id' => $staffUser->id,
            'role' => 'trainer',
            'status' => 'approved', // Facility level approved
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        session(['active_gym_id' => $this->gym->id]);

        // 1. currentRole() strictly returns null
        $this->assertNull($staffUser->currentRole());

        // 2. Operational API returns 403
        $response = $this->actingAs($staffUser)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->postJson('/api/facility/switch', ['gym_id' => $this->gym->id]);
        $response->assertStatus(403);

        // 3. Web request redirects to under-review
        $webResponse = $this->actingAs($staffUser)
            ->withSession(['active_gym_id' => $this->gym->id])
            ->get('/dashboard');
        $webResponse->assertRedirect(route('application.under-review'));
    }

    /**
     * Test 5.6: Rate limiting on GET /invitations/{token} enforces 10 requests per minute limit.
     */
    public function test_rate_limiting_on_invitation_view(): void
    {
        $result = InvitationTokenService::createInvitation(
            gym: $this->gym,
            inviter: $this->owner,
            rawEmail: 'rate.limit.view@example.com',
            role: 'trainer'
        );

        $token = $result['plainTextToken'];

        // Make 10 permitted requests
        for ($i = 0; $i < 10; $i++) {
            $response = $this->getJson("/invitations/{$token}");
            $response->assertStatus(200);
        }

        // The 11th request must be throttled with 429
        $throttled = $this->getJson("/invitations/{$token}");
        $throttled->assertStatus(429);
    }

    /**
     * Test 5.7: Rate limiting on POST /invitations/{token}/accept enforces 5 requests per minute limit.
     */
    public function test_rate_limiting_on_invitation_action(): void
    {
        $bogusToken = str_repeat('e', 64);

        // Make 5 requests
        for ($i = 0; $i < 5; $i++) {
            $response = $this->postJson("/invitations/{$bogusToken}/accept", [
                'name' => 'Throttle Test',
                'password' => 'Password@123456',
                'password_confirmation' => 'Password@123456',
            ]);
            $response->assertStatus(404);
        }

        // The 6th request must be throttled with 429
        $throttled = $this->postJson("/invitations/{$bogusToken}/accept", [
            'name' => 'Throttle Test',
            'password' => 'Password@123456',
            'password_confirmation' => 'Password@123456',
        ]);
        $throttled->assertStatus(429);
    }
}
