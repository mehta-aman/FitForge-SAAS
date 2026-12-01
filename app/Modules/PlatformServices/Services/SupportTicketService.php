<?php

namespace App\Modules\PlatformServices\Services;

use App\Models\Gym;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use App\Modules\PlatformServices\Exceptions\SupportTicketException;
use App\Modules\PlatformServices\Exceptions\UnauthorizedTicketAccessException;
use App\Services\PlatformAuditService;
use App\Services\TenantContext;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class SupportTicketService implements SupportTicketServiceInterface
{
    /**
     * Allowed ticket statuses.
     */
    public const ALLOWED_STATUSES = ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'];

    /**
     * Create a new support ticket.
     * Enforces strict tenant isolation: manipulated gym_id in payload is stripped for non-superadmins.
     *
     * @param array{subject: string, category: string, priority?: string, message: string} $data
     */
    public function createTicket(User $creator, array $data, ?Gym $gym = null): SupportTicket
    {
        return DB::transaction(function () use ($creator, $data, $gym) {
            $gymId = null;

            if ($creator->isSuperAdmin()) {
                $gymId = $gym?->id ?? ($data['gym_id'] ?? null);
            } else {
                // Non-superadmin: strictly enforce active gym from TenantContext or creator profile
                $activeGymId = app()->bound(TenantContext::class) ? app(TenantContext::class)->getTenantId() : null;
                $gymId = $gym?->id ?? $activeGymId ?? $creator->gym_id;
            }

            $ticketNumber = 'TCK-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

            $ticket = SupportTicket::create([
                'ticket_number' => $ticketNumber,
                'gym_id' => $gymId,
                'creator_user_id' => $creator->id,
                'subject' => $data['subject'],
                'category' => $data['category'] ?? 'general',
                'priority' => $data['priority'] ?? 'medium',
                'status' => 'open',
            ]);

            if (!empty($data['message'])) {
                SupportTicketReply::create([
                    'ticket_id' => $ticket->id,
                    'user_id' => $creator->id,
                    'is_internal_note' => false,
                    'message' => $data['message'],
                ]);
            }

            PlatformAuditService::log(
                action: 'support_ticket.created',
                gymId: $ticket->gym_id,
                entity: $ticket,
                newValues: [
                    'ticket_number' => $ticket->ticket_number,
                    'subject' => $ticket->subject,
                    'category' => $ticket->category,
                ],
                reason: "Support ticket {$ticket->ticket_number} created by {$creator->name}",
                request: request()
            );

            return $ticket;
        });
    }

    /**
     * Add a reply or internal note to an existing ticket.
     */
    public function addReply(
        SupportTicket $ticket,
        User $user,
        string $message,
        bool $isInternalNote = false,
        ?string $attachmentUrl = null
    ): SupportTicketReply {
        if (!$this->canUserAccessTicket($user, $ticket)) {
            throw new UnauthorizedTicketAccessException('Unauthorized to access or reply to this support ticket.');
        }

        // Only Platform Super Admins can post internal support notes
        if ($isInternalNote && !$user->isSuperAdmin()) {
            throw new UnauthorizedTicketAccessException('Unauthorized: Only Platform Super Admins can post internal support notes.');
        }

        return DB::transaction(function () use ($ticket, $user, $message, $isInternalNote, $attachmentUrl) {
            $reply = SupportTicketReply::create([
                'ticket_id' => $ticket->id,
                'user_id' => $user->id,
                'is_internal_note' => $isInternalNote,
                'message' => $message,
                'attachment_url' => $attachmentUrl,
            ]);

            if (!$isInternalNote && $ticket->status === 'open') {
                $ticket->update(['status' => 'in_progress']);
            }

            PlatformAuditService::log(
                action: 'support_ticket.replied',
                gymId: $ticket->gym_id,
                entity: $reply,
                reason: $isInternalNote ? 'Added internal support note' : 'Submitted reply to ticket thread',
                request: request()
            );

            return $reply;
        });
    }

    /**
     * Assign a ticket to a platform support agent / super admin.
     * Strictly restricted to Platform Super Admins.
     */
    public function assignTicket(SupportTicket $ticket, User $assignee, ?User $actor = null): SupportTicket
    {
        $actor = $actor ?? auth()->user();

        if (!$actor || !$actor->isSuperAdmin()) {
            throw new UnauthorizedTicketAccessException('Unauthorized: Only Platform Super Admins can assign or reassign support tickets.');
        }

        $oldAssignedId = $ticket->assigned_to_user_id;
        $ticket->update(['assigned_to_user_id' => $assignee->id]);

        PlatformAuditService::log(
            action: 'support_ticket.assigned',
            gymId: $ticket->gym_id,
            entity: $ticket,
            oldValues: ['assigned_to_user_id' => $oldAssignedId],
            newValues: ['assigned_to_user_id' => $assignee->id],
            reason: "Support ticket assigned to {$assignee->name} by {$actor->name}",
            request: request()
        );

        return $ticket;
    }

    /**
     * Update the ticket's resolution status.
     */
    public function updateStatus(SupportTicket $ticket, string $status, ?User $actor = null): SupportTicket
    {
        $actor = $actor ?? auth()->user();

        if (!$actor) {
            throw new UnauthorizedTicketAccessException('Authentication required.');
        }

        if (!in_array($status, self::ALLOWED_STATUSES, true)) {
            throw new SupportTicketException("Invalid ticket status: '{$status}'. Allowed: " . implode(', ', self::ALLOWED_STATUSES));
        }

        $isAuthorized = false;
        if ($actor->isSuperAdmin()) {
            $isAuthorized = true;
        } elseif ($actor->role === 'owner') {
            $activeGymId = app()->bound(TenantContext::class) ? app(TenantContext::class)->getTenantId() : null;
            $userGymId = $activeGymId ?? $actor->gym_id;

            if ($ticket->gym_id !== null && (int) $ticket->gym_id === (int) $userGymId && $status === 'closed') {
                $isAuthorized = true;
            }
        }

        if (!$isAuthorized) {
            throw new UnauthorizedTicketAccessException('Unauthorized to update status for this support ticket.');
        }

        $oldStatus = $ticket->status;
        $updates = ['status' => $status];

        if ($status === 'resolved' || $status === 'closed') {
            $updates['resolved_at'] = now();
        }

        $ticket->update($updates);

        PlatformAuditService::log(
            action: 'support_ticket.status_changed',
            gymId: $ticket->gym_id,
            entity: $ticket,
            oldValues: ['status' => $oldStatus],
            newValues: ['status' => $status],
            reason: "Support ticket marked as {$status} by {$actor->name}",
            request: request()
        );

        return $ticket;
    }

    /**
     * Query support tickets accessible to a user, honoring tenant and role boundaries.
     *
     * @param array<string, mixed> $filters
     */
    public function getTicketsForUser(User $user, ?Gym $gym = null, array $filters = []): LengthAwarePaginator
    {
        $query = SupportTicket::with(['gym:id,name', 'creator:id,name,email', 'assignedTo:id,name'])
            ->latest('id');

        if (!$user->isSuperAdmin()) {
            $activeGymId = app()->bound(TenantContext::class) ? app(TenantContext::class)->getTenantId() : null;
            $userGymId = $gym?->id ?? $activeGymId ?? $user->gym_id;

            $query->where(function ($q) use ($user, $userGymId) {
                if ($userGymId !== null) {
                    $q->where('gym_id', $userGymId);
                } else {
                    $q->where('creator_user_id', $user->id);
                }
            });
        } elseif ($gym !== null) {
            $query->where('gym_id', $gym->id);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['priority'])) {
            $query->where('priority', $filters['priority']);
        }

        if (!empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('ticket_number', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%");
            });
        }

        return $query->paginate($filters['per_page'] ?? 20);
    }

    /**
     * Determine if a user can view or interact with a ticket.
     */
    public function canUserAccessTicket(User $user, SupportTicket $ticket): bool
    {
        if ($user->isSuperAdmin()) {
            return true;
        }

        if ($ticket->creator_user_id === $user->id) {
            return true;
        }

        $activeGymId = app()->bound(TenantContext::class) ? app(TenantContext::class)->getTenantId() : null;
        $userGymId = $activeGymId ?? $user->gym_id;

        if ($ticket->gym_id !== null && $userGymId !== null && (int) $ticket->gym_id === (int) $userGymId) {
            return in_array($user->role, ['owner', 'manager', 'admin', 'staff'], true);
        }

        return false;
    }
}
