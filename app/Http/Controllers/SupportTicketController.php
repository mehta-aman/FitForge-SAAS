<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use App\Models\User;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SupportTicketController extends Controller
{
    public function __construct(
        protected SupportTicketServiceInterface $ticketService
    ) {}

    /**
     * List support tickets accessible to the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $tickets = $this->ticketService->getTicketsForUser(
            user: $request->user(),
            filters: $request->only(['status', 'priority', 'category', 'search', 'per_page'])
        );

        return response()->json($tickets);
    }

    /**
     * Create a new support ticket.
     * Enforces tenant isolation server-side.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'subject' => 'required|string|max:255',
            'category' => 'required|string|max:50',
            'priority' => 'nullable|string|in:low,medium,high,urgent',
            'message' => 'required|string|min:5',
        ]);

        $ticket = $this->ticketService->createTicket(
            creator: $request->user(),
            data: $validated
        );

        return response()->json([
            'status' => 'success',
            'ticket' => $ticket->load('replies'),
        ], 201);
    }

    /**
     * Show a support ticket thread.
     * Enforces IDOR protection.
     */
    public function show(Request $request, SupportTicket $ticket): JsonResponse
    {
        Gate::authorize('view', $ticket);

        $ticket->load(['gym:id,name', 'creator:id,name,email', 'assignedTo:id,name', 'replies.user:id,name,role']);

        return response()->json([
            'ticket' => $ticket,
        ]);
    }

    /**
     * Submit a reply to a support ticket.
     */
    public function reply(Request $request, SupportTicket $ticket): JsonResponse
    {
        Gate::authorize('reply', $ticket);

        $validated = $request->validate([
            'message' => 'required|string|min:2',
            'attachment_url' => 'nullable|string|max:2048',
        ]);

        $reply = $this->ticketService->addReply(
            ticket: $ticket,
            user: $request->user(),
            message: $validated['message'],
            isInternalNote: false,
            attachmentUrl: $validated['attachment_url'] ?? null
        );

        return response()->json([
            'status' => 'success',
            'reply' => $reply->load('user:id,name,role'),
        ], 201);
    }

    /**
     * Assign a ticket. Strictly restricted to Platform Super Admins.
     */
    public function assign(Request $request, SupportTicket $ticket): JsonResponse
    {
        Gate::authorize('assign', $ticket);

        $validated = $request->validate([
            'assigned_to_user_id' => 'required|exists:users,id',
        ]);

        $assignee = User::findOrFail($validated['assigned_to_user_id']);

        $ticket = $this->ticketService->assignTicket(
            ticket: $ticket,
            assignee: $assignee,
            actor: $request->user()
        );

        return response()->json([
            'status' => 'success',
            'ticket' => $ticket,
        ]);
    }

    /**
     * Update ticket status.
     */
    public function updateStatus(Request $request, SupportTicket $ticket): JsonResponse
    {
        Gate::authorize('updateStatus', $ticket);

        $validated = $request->validate([
            'status' => 'required|string|in:open,in_progress,waiting_customer,resolved,closed',
        ]);

        $ticket = $this->ticketService->updateStatus(
            ticket: $ticket,
            status: $validated['status'],
            actor: $request->user()
        );

        return response()->json([
            'status' => 'success',
            'ticket' => $ticket,
        ]);
    }
}
