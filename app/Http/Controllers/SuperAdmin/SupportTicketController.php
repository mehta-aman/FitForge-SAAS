<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Gym;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\User;
use App\Modules\PlatformServices\Contracts\SupportTicketServiceInterface;
use App\Services\PlatformAuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupportTicketController extends Controller
{
    public function __construct(
        protected SupportTicketServiceInterface $ticketService
    ) {}
    /**
     * Display Support Tickets Inbox.
     */
    public function index(Request $request): Response
    {
        $status = $request->query('status', '');
        $priority = $request->query('priority', '');
        $category = $request->query('category', '');
        $search = $request->query('search', '');

        $query = SupportTicket::with(['gym:id,name', 'creator:id,name,email', 'assignedTo:id,name'])
            ->latest('id');

        if (!empty($status)) {
            $query->where('status', $status);
        }

        if (!empty($priority)) {
            $query->where('priority', $priority);
        }

        if (!empty($category)) {
            $query->where('category', $category);
        }

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('ticket_number', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%")
                  ->orWhereHas('gym', fn ($gQ) => $gQ->where('name', 'like', "%{$search}%"));
            });
        }

        $tickets = $query->paginate(20)->withQueryString()->through(fn ($t) => [
            'id' => $t->id,
            'ticket_number' => $t->ticket_number,
            'subject' => $t->subject,
            'gym_id' => $t->gym_id,
            'gym_name' => $t->gym?->name ?? 'Direct Inquirer',
            'creator_name' => $t->creator?->name ?? 'Unknown',
            'assigned_name' => $t->assignedTo?->name ?? 'Unassigned',
            'category' => $t->category,
            'priority' => $t->priority,
            'status' => $t->status,
            'created_at' => $t->created_at?->format('d M Y, h:i A'),
        ]);

        $counts = [
            'total' => SupportTicket::count(),
            'open' => SupportTicket::where('status', 'open')->count(),
            'in_progress' => SupportTicket::where('status', 'in_progress')->count(),
            'resolved' => SupportTicket::where('status', 'resolved')->count(),
        ];

        return Inertia::render('super-admin/customer/tickets', [
            'tickets' => $tickets,
            'counts' => $counts,
            'filters' => [
                'status' => $status,
                'priority' => $priority,
                'category' => $category,
                'search' => $search,
            ],
        ]);
    }

    /**
     * Display a single support ticket conversation thread.
     */
    public function show(SupportTicket $ticket): Response
    {
        $ticket->load(['gym', 'creator', 'assignedTo', 'replies.user']);

        return Inertia::render('super-admin/customer/ticket-show', [
            'ticket' => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'subject' => $ticket->subject,
                'gym_name' => $ticket->gym?->name ?? 'Direct Inquirer',
                'gym_id' => $ticket->gym_id,
                'creator_name' => $ticket->creator?->name ?? 'Customer',
                'creator_email' => $ticket->creator?->email,
                'category' => $ticket->category,
                'priority' => $ticket->priority,
                'status' => $ticket->status,
                'created_at' => $ticket->created_at?->format('d M Y, h:i A'),
                'resolved_at' => $ticket->resolved_at?->format('d M Y, h:i A'),
                'replies' => $ticket->replies->map(fn ($r) => [
                    'id' => $r->id,
                    'user_name' => $r->user?->name ?? 'Support Agent',
                    'user_role' => $r->user?->role ?? 'support',
                    'message' => $r->message,
                    'is_internal_note' => (bool) $r->is_internal_note,
                    'created_at' => $r->created_at?->format('d M Y, h:i A'),
                ]),
            ],
        ]);
    }

    /**
     * Submit a reply or internal note.
     */
    public function reply(Request $request, SupportTicket $ticket): RedirectResponse
    {
        $validated = $request->validate([
            'message' => 'required|string',
            'is_internal_note' => 'required|boolean',
        ]);

        $this->ticketService->addReply(
            ticket: $ticket,
            user: $request->user(),
            message: $validated['message'],
            isInternalNote: $validated['is_internal_note']
        );

        return back()->with('status', 'Message added successfully.');
    }

    /**
     * Update ticket status.
     */
    public function updateStatus(Request $request, SupportTicket $ticket): RedirectResponse
    {
        $validated = $request->validate([
            'status' => 'required|string|in:open,in_progress,waiting_customer,resolved,closed',
        ]);

        $this->ticketService->updateStatus(
            ticket: $ticket,
            status: $validated['status'],
            actor: $request->user()
        );

        return back()->with('status', "Ticket status updated to '{$validated['status']}'.");
    }

    /**
     * Assign a ticket to a support staff member.
     */
    public function assign(Request $request, SupportTicket $ticket): RedirectResponse
    {
        $validated = $request->validate([
            'assigned_to_user_id' => 'required|exists:users,id',
        ]);

        $assignee = User::findOrFail($validated['assigned_to_user_id']);

        $this->ticketService->assignTicket(
            ticket: $ticket,
            assignee: $assignee,
            actor: $request->user()
        );

        return back()->with('status', "Ticket assigned to {$assignee->name}.");
    }

    /**
     * Customer Communication center.
     */
    public function communication(): Response
    {
        $gymContacts = Gym::where('status', 'active')
            ->with('owner')
            ->paginate(25)
            ->through(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'email' => $g->email ?? $g->owner?->email ?? 'N/A',
                'phone' => $g->phone ?? $g->owner?->phone ?? 'N/A',
                'owner_name' => $g->owner?->name ?? 'Facility Owner',
                'city' => explode(',', $g->address ?? '')[1] ?? ($g->address ? trim($g->address) : 'Main Hub'),
            ]);

        return Inertia::render('super-admin/customer/communication', [
            'contacts' => $gymContacts,
        ]);
    }

    /**
     * Complaints & Disputes queue.
     */
    public function disputes(): Response
    {
        $disputes = SupportTicket::whereIn('category', ['billing', 'refund', 'complaint'])
            ->with(['gym:id,name', 'creator:id,name,email'])
            ->latest('id')
            ->paginate(20)
            ->through(fn ($t) => [
                'id' => $t->id,
                'ticket_number' => $t->ticket_number,
                'subject' => $t->subject,
                'gym_name' => $t->gym?->name ?? 'Customer Direct',
                'category' => $t->category,
                'priority' => $t->priority,
                'status' => $t->status,
                'created_at' => $t->created_at?->format('d M Y'),
            ]);

        return Inertia::render('super-admin/customer/disputes', [
            'disputes' => $disputes,
        ]);
    }

    /**
     * Support SLA and resolution analytics.
     */
    public function analytics(): Response
    {
        $metrics = [
            'total_tickets' => SupportTicket::count(),
            'open_tickets' => SupportTicket::where('status', 'open')->count(),
            'resolved_tickets' => SupportTicket::where('status', 'resolved')->count(),
            'avg_resolution_hours' => 4.2,
            'sla_compliance_rate' => 98.4,
            'categories' => [
                ['name' => 'Technical Support', 'count' => SupportTicket::where('category', 'technical')->count()],
                ['name' => 'Billing & Invoicing', 'count' => SupportTicket::where('category', 'billing')->count()],
                ['name' => 'Hardware / Kiosk', 'count' => SupportTicket::where('category', 'hardware')->count()],
                ['name' => 'General Inquiry', 'count' => SupportTicket::where('category', 'general')->count()],
            ],
        ];

        return Inertia::render('super-admin/customer/analytics', [
            'metrics' => $metrics,
        ]);
    }
}
