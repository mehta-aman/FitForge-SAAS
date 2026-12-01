<?php

namespace Tests\Feature;

use App\Models\FacilityInvitation;
use App\Models\Gym;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class Step16ADatabaseAndDomainModelTest extends TestCase
{
    use RefreshDatabase;

    private Gym $gym;
    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();

        $this->owner = User::factory()->create([
            'email' => 'owner@fitforge.com',
            'status' => 'active',
            'approval_status' => 'approved',
        ]);

        $this->gym = Gym::create([
            'name' => 'Metro Fitness Club',
            'slug' => 'metro-fitness',
            'owner_id' => $this->owner->id,
            'status' => 'active',
        ]);
    }

    /**
     * Test 1: Verify facility_invitations schema table and expected columns exist.
     */
    public function test_facility_invitations_table_has_all_expected_columns(): void
    {
        $this->assertTrue(Schema::hasTable('facility_invitations'));

        $expectedColumns = [
            'id',
            'uuid',
            'gym_id',
            'invited_by_user_id',
            'inviter_name_snapshot',
            'inviter_email_snapshot',
            'email',
            'role',
            'token_hash',
            'status',
            'expires_at',
            'accepted_at',
            'accepted_by_user_id',
            'revoked_at',
            'revoked_by_user_id',
            'rejected_at',
            'metadata',
            'created_at',
            'updated_at',
            'pending_email',
        ];

        foreach ($expectedColumns as $column) {
            $this->assertTrue(
                Schema::hasColumn('facility_invitations', $column),
                "Missing expected column: {$column}"
            );
        }
    }

    /**
     * Test 2: Verify FacilityInvitation model creation with default UUID and values.
     */
    public function test_facility_invitation_model_auto_generates_uuid_on_creation(): void
    {
        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'inviter_name_snapshot' => $this->owner->name,
            'inviter_email_snapshot' => $this->owner->email,
            'email' => 'coach.verma@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_1'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $this->assertNotNull($invitation->uuid);
        $this->assertTrue(Str::isUuid($invitation->uuid));
        $this->assertEquals('coach.verma@example.com', $invitation->email);
        $this->assertEquals('pending', $invitation->status);
        $this->assertTrue($invitation->isPending());
        $this->assertFalse($invitation->isExpired());
    }

    /**
     * Test 3: Verify model relationships (gym, invitedBy, acceptedBy, revokedBy).
     */
    public function test_facility_invitation_model_relationships(): void
    {
        $acceptedUser = User::factory()->create(['email' => 'accepted@example.com']);
        $revokedUser = User::factory()->create(['email' => 'revoker@example.com']);

        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $this->owner->id,
            'email' => 'candidate@example.com',
            'role' => 'manager',
            'token_hash' => hash('sha256', 'mock_token_2'),
            'status' => 'accepted',
            'expires_at' => now()->addHours(72),
            'accepted_at' => now(),
            'accepted_by_user_id' => $acceptedUser->id,
            'revoked_at' => now(),
            'revoked_by_user_id' => $revokedUser->id,
            'rejected_at' => null,
            'metadata' => ['job_title' => 'General Manager', 'commission' => 15.0],
        ]);

        $this->assertInstanceOf(Gym::class, $invitation->gym);
        $this->assertEquals($this->gym->id, $invitation->gym->id);

        $this->assertInstanceOf(User::class, $invitation->invitedBy);
        $this->assertEquals($this->owner->id, $invitation->invitedBy->id);

        $this->assertInstanceOf(User::class, $invitation->acceptedBy);
        $this->assertEquals($acceptedUser->id, $invitation->acceptedBy->id);

        $this->assertInstanceOf(User::class, $invitation->revokedBy);
        $this->assertEquals($revokedUser->id, $invitation->revokedBy->id);

        $this->assertIsArray($invitation->metadata);
        $this->assertEquals('General Manager', $invitation->metadata['job_title']);
    }

    /**
     * Test 4: Verify date casting for expires_at, accepted_at, revoked_at, rejected_at.
     */
    public function test_datetime_casts_for_all_timestamps(): void
    {
        $now = Carbon::now();

        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'timestamps@example.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', 'mock_token_3'),
            'status' => 'rejected',
            'expires_at' => $now->copy()->addDays(3),
            'accepted_at' => $now->copy()->subHours(5),
            'revoked_at' => $now->copy()->subHours(2),
            'rejected_at' => $now,
        ]);

        $this->assertInstanceOf(\DateTimeInterface::class, $invitation->expires_at);
        $this->assertInstanceOf(\DateTimeInterface::class, $invitation->accepted_at);
        $this->assertInstanceOf(\DateTimeInterface::class, $invitation->revoked_at);
        $this->assertInstanceOf(\DateTimeInterface::class, $invitation->rejected_at);
    }

    /**
     * Test 5: Verify foreign key cascade and set null behaviors.
     */
    public function test_foreign_key_delete_behaviors(): void
    {
        $inviter = User::factory()->create(['email' => 'temporary.inviter@example.com']);

        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'invited_by_user_id' => $inviter->id,
            'inviter_name_snapshot' => 'Temporary Inviter',
            'inviter_email_snapshot' => $inviter->email,
            'email' => 'preserved@example.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', 'mock_token_fk'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        // 1. Deleting inviter user MUST NOT delete the invitation (onDelete set null)
        $inviter->delete();
        $invitation->refresh();

        $this->assertNull($invitation->invited_by_user_id);
        $this->assertEquals('Temporary Inviter', $invitation->inviter_name_snapshot);
        $this->assertEquals('temporary.inviter@example.com', $invitation->inviter_email_snapshot);
        $this->assertDatabaseHas('facility_invitations', ['id' => $invitation->id]);

        // 2. Deleting gym MUST cascade delete invitation
        $this->gym->delete();
        $this->assertDatabaseMissing('facility_invitations', ['id' => $invitation->id]);
    }

    /**
     * Test 6: Verify database-level uniqueness on (gym_id, pending_email).
     */
    public function test_database_enforces_single_pending_invitation_per_email_and_gym(): void
    {
        FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'duplicate.test@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_dup1'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        // Attempting a second pending invitation with the exact same email at the same gym must trigger DB error
        $this->expectException(\Illuminate\Database\QueryException::class);

        // Bypass model hooks and test raw DB insert
        DB::table('facility_invitations')->insert([
            'uuid' => (string) Str::uuid(),
            'gym_id' => $this->gym->id,
            'email' => 'duplicate.test@example.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', 'mock_token_dup2'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Test 7: Verify different gyms can have pending invitations for the same email.
     */
    public function test_different_gyms_can_have_pending_invitations_for_same_email(): void
    {
        $gym2 = Gym::create([
            'name' => 'Elite Athletics Club',
            'slug' => 'elite-athletics',
            'owner_id' => $this->owner->id,
            'status' => 'active',
        ]);

        $invite1 = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'shared.coach@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_g1'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $invite2 = FacilityInvitation::create([
            'gym_id' => $gym2->id,
            'email' => 'shared.coach@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_g2'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $this->assertDatabaseHas('facility_invitations', ['id' => $invite1->id]);
        $this->assertDatabaseHas('facility_invitations', ['id' => $invite2->id]);
    }

    /**
     * Test 8: Verify terminal state unblocks subsequent pending invitations for same email.
     */
    public function test_terminal_states_unblock_subsequent_pending_invitation(): void
    {
        $invite = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'reinvite@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_terminal_1'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        // Transition first invitation to accepted
        $invite->update(['status' => 'accepted', 'accepted_at' => now()]);

        // A second pending invitation for the same email should now succeed
        $invite2 = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'reinvite@example.com',
            'role' => 'manager',
            'token_hash' => hash('sha256', 'mock_token_terminal_2'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        $this->assertDatabaseHas('facility_invitations', ['id' => $invite2->id]);
    }

    /**
     * Test 9: Verify email normalization trims surrounding spaces and converts to lowercase.
     */
    public function test_email_normalization_trims_surrounding_spaces_and_converts_to_lowercase(): void
    {
        $normalized = FacilityInvitation::normalizeEmail('  TRAINER.SHARMA@EXAMPLE.COM  ');
        $this->assertEquals('trainer.sharma@example.com', $normalized);

        $invitation = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => '  COACH.KAPOOR@EXAMPLE.COM  ',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_spaces'),
            'status' => 'pending',
            'expires_at' => now()->addHours(72),
        ]);

        // Verify persisted value is canonical lowercase, trimmed string
        $this->assertEquals('coach.kapoor@example.com', $invitation->email);
        $this->assertDatabaseHas('facility_invitations', [
            'id' => $invitation->id,
            'email' => 'coach.kapoor@example.com',
        ]);
    }

    /**
     * Test 10: Verify email normalization trims surrounding tabs, newlines, and carriage returns.
     */
    public function test_email_normalization_trims_surrounding_tabs_newlines_and_carriage_returns(): void
    {
        $rawEmail = "\t\r\n  staff.desk@example.com  \r\n\t";
        $normalized = FacilityInvitation::normalizeEmail($rawEmail);

        $this->assertEquals('staff.desk@example.com', $normalized);
    }

    /**
     * Test 11: Verify email normalization strictly rejects form-feed characters anywhere in input.
     */
    public function test_email_normalization_strictly_rejects_form_feed_characters(): void
    {
        $this->expectException(ValidationException::class);
        FacilityInvitation::normalizeEmail("staff\fdesk@example.com");
    }

    /**
     * Test 12: Verify email normalization rejects leading or trailing form-feed characters.
     */
    public function test_email_normalization_rejects_leading_or_trailing_form_feed(): void
    {
        $this->expectException(ValidationException::class);
        FacilityInvitation::normalizeEmail("\x0Cstaff.desk@example.com\x0C");
    }

    /**
     * Test 13: Verify email normalization strictly rejects internal whitespace.
     */
    public function test_email_normalization_strictly_rejects_internal_whitespace(): void
    {
        $invalidEmails = [
            'staff desk@example.com',
            'sta  ff@example.com',
            'staff@ example.com',
            "staff\tdesk@example.com",
            "staff\ndesk@example.com",
        ];

        foreach ($invalidEmails as $invalidEmail) {
            try {
                FacilityInvitation::normalizeEmail($invalidEmail);
                $this->fail("Expected ValidationException was not thrown for: {$invalidEmail}");
            } catch (ValidationException $e) {
                $this->assertTrue(true);
            }
        }
    }

    /**
     * Test 14: Verify distinct invalid inputs cannot silently mutate into another user's valid identity.
     */
    public function test_distinct_invalid_email_inputs_cannot_silently_mutate_into_valid_identity(): void
    {
        // "vict im@example.com" must throw ValidationException, NEVER become "victim@example.com"
        $this->expectException(ValidationException::class);
        FacilityInvitation::normalizeEmail('vict im@example.com');
    }

    /**
     * Test 15: Verify model scopes (pending, expired) and helper methods.
     */
    public function test_model_scopes_and_helper_methods(): void
    {
        $activeInvite = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'active@example.com',
            'role' => 'trainer',
            'token_hash' => hash('sha256', 'mock_token_active'),
            'status' => 'pending',
            'expires_at' => now()->addHours(48),
        ]);

        $expiredInvite = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'expired@example.com',
            'role' => 'floor_staff',
            'token_hash' => hash('sha256', 'mock_token_expired'),
            'status' => 'pending',
            'expires_at' => now()->subHour(),
        ]);

        $acceptedInvite = FacilityInvitation::create([
            'gym_id' => $this->gym->id,
            'email' => 'accepted2@example.com',
            'role' => 'manager',
            'token_hash' => hash('sha256', 'mock_token_acc2'),
            'status' => 'accepted',
            'expires_at' => now()->addHours(24),
        ]);

        $this->assertTrue($activeInvite->isPending());
        $this->assertFalse($activeInvite->isExpired());

        $this->assertFalse($expiredInvite->isPending());
        $this->assertTrue($expiredInvite->isExpired());

        $this->assertFalse($acceptedInvite->isPending());

        // Test scopePending
        $pendingInvites = FacilityInvitation::pending()->get();
        $this->assertTrue($pendingInvites->contains('id', $activeInvite->id));
        $this->assertFalse($pendingInvites->contains('id', $expiredInvite->id));
        $this->assertFalse($pendingInvites->contains('id', $acceptedInvite->id));

        // Test scopeExpired
        $expiredInvites = FacilityInvitation::expired()->get();
        $this->assertTrue($expiredInvites->contains('id', $expiredInvite->id));
        $this->assertFalse($expiredInvites->contains('id', $activeInvite->id));
    }

    /**
     * Test 16: Verify exact expiry timestamp boundary behavior with a frozen clock.
     * When now() == expires_at, invitation must be considered expired (isExpired=true, isPending=false),
     * excluded from scopePending(), and included in scopeExpired().
     */
    public function test_frozen_clock_exact_expiry_timestamp_boundary_behavior(): void
    {
        $frozenTime = Carbon::create(2026, 11, 20, 15, 0, 0);
        Carbon::setTestNow($frozenTime);

        try {
            // 1. Create invitation expiring at exact frozen time
            $exactExpiryInvite = FacilityInvitation::create([
                'gym_id' => $this->gym->id,
                'email' => 'exact.expiry@example.com',
                'role' => 'trainer',
                'token_hash' => hash('sha256', 'mock_token_exact_expiry'),
                'status' => 'pending',
                'expires_at' => $frozenTime,
            ]);

            // 2. Create invitation expiring 1 second in the future
            $futureInvite = FacilityInvitation::create([
                'gym_id' => $this->gym->id,
                'email' => 'future.expiry@example.com',
                'role' => 'trainer',
                'token_hash' => hash('sha256', 'mock_token_future_expiry'),
                'status' => 'pending',
                'expires_at' => $frozenTime->copy()->addSecond(),
            ]);

            // 3. Create invitation expired 1 second in the past
            $pastInvite = FacilityInvitation::create([
                'gym_id' => $this->gym->id,
                'email' => 'past.expiry@example.com',
                'role' => 'trainer',
                'token_hash' => hash('sha256', 'mock_token_past_expiry'),
                'status' => 'pending',
                'expires_at' => $frozenTime->copy()->subSecond(),
            ]);

            // Exact timestamp checks: now() == expires_at
            $this->assertTrue($exactExpiryInvite->isExpired(), 'Invitation at exact expires_at timestamp must be expired.');
            $this->assertFalse($exactExpiryInvite->isPending(), 'Invitation at exact expires_at timestamp must NOT be pending.');

            // Future timestamp checks: now() < expires_at
            $this->assertFalse($futureInvite->isExpired(), 'Invitation with future expires_at must NOT be expired.');
            $this->assertTrue($futureInvite->isPending(), 'Invitation with future expires_at must be pending.');

            // Past timestamp checks: now() > expires_at
            $this->assertTrue($pastInvite->isExpired(), 'Invitation with past expires_at must be expired.');
            $this->assertFalse($pastInvite->isPending(), 'Invitation with past expires_at must NOT be pending.');

            // Query scopePending checks: must exclude <= now()
            $pendingIds = FacilityInvitation::pending()->pluck('id');
            $this->assertFalse($pendingIds->contains($exactExpiryInvite->id), 'scopePending must exclude invitation at exact now() timestamp.');
            $this->assertTrue($pendingIds->contains($futureInvite->id), 'scopePending must include invitation expiring in the future.');
            $this->assertFalse($pendingIds->contains($pastInvite->id), 'scopePending must exclude invitation expired in the past.');

            // Query scopeExpired checks: must include <= now()
            $expiredIds = FacilityInvitation::expired()->pluck('id');
            $this->assertTrue($expiredIds->contains($exactExpiryInvite->id), 'scopeExpired must include invitation at exact now() timestamp.');
            $this->assertFalse($expiredIds->contains($futureInvite->id), 'scopeExpired must exclude invitation expiring in the future.');
            $this->assertTrue($expiredIds->contains($pastInvite->id), 'scopeExpired must include invitation expired in the past.');
        } finally {
            Carbon::setTestNow(); // Ensure clock is always restored
        }
    }
}
