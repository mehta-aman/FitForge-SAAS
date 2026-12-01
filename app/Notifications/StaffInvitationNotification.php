<?php

namespace App\Notifications;

use App\Models\FacilityInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class StaffInvitationNotification extends Notification implements ShouldQueue, ShouldBeEncrypted
{
    use Queueable;

    /**
     * Create a new notification instance.
     *
     * @param FacilityInvitation $invitation
     * @param string $plainTextToken The 256-bit plaintext token (used strictly to construct the ephemeral URL)
     */
    public function __construct(
        public FacilityInvitation $invitation,
        #[\SensitiveParameter]
        public string $plainTextToken
    ) {
        $this->afterCommit();
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $gym = $this->invitation->gym;
        $gymName = $gym?->name ?? 'FitForge Facility';
        $inviterName = $this->invitation->inviter_name_snapshot ?? 'A facility administrator';
        $roleName = ucfirst(str_replace('_', ' ', $this->invitation->role));
        $actionUrl = route('invitations.view', ['token' => $this->plainTextToken]);

        return (new MailMessage)
            ->subject("You have been invited to join {$gymName} on FitForge")
            ->greeting("Hello!")
            ->line("{$inviterName} has invited you to join {$gymName} as a {$roleName}.")
            ->line('Click the button below to review and accept your staff invitation:')
            ->action('View Invitation', $actionUrl)
            ->line('Security Notice: This invitation link is cryptographically secured, single-use, and expires in 72 hours.')
            ->line('If you did not expect this invitation, you may safely decline it or ignore this message.');
    }
}
