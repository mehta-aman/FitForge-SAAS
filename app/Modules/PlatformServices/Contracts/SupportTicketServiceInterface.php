<?php

namespace App\Modules\PlatformServices\Contracts;

use App\Models\Gym;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface SupportTicketServiceInterface
{
    /**
     * Create a new support ticket.
     *
     * @param array{subject: string, category: string, priority?: string, message: string} $data
     */
    public function createTicket(User $creator, array $data, ?Gym $gym = null): SupportTicket;

    /**
     * Add a reply or internal note to an existing ticket.
     */
    public function addReply(
        SupportTicket $ticket,
        User $user,
        string $message,
        bool $isInternalNote = false,
        ?string $attachmentUrl = null
    ): SupportTicketReply;

    /**
     * Assign a ticket to a platform support agent / super admin.
     */
    public function assignTicket(SupportTicket $ticket, User $assignee, ?User $actor = null): SupportTicket;

    /**
     * Update the ticket's resolution status.
     */
    public function updateStatus(SupportTicket $ticket, string $status, ?User $actor = null): SupportTicket;

    /**
     * Query support tickets accessible to a user, honoring tenant and role boundaries.
     *
     * @param array<string, mixed> $filters
     */
    public function getTicketsForUser(User $user, ?Gym $gym = null, array $filters = []): LengthAwarePaginator;

    /**
     * Determine if a user can view or interact with a ticket.
     */
    public function canUserAccessTicket(User $user, SupportTicket $ticket): bool;
}
