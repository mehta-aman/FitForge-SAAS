<?php

namespace App\Console\Commands;

use App\Models\Gym;
use App\Modules\Membership\Services\MembershipLifecycleService;
use Illuminate\Console\Command;

class ProcessMembershipFreezes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'membership:process-freezes {--gym= : Scope to specific gym ID}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process expired membership freezes, extend pass expiries, and transition scheduled memberships';

    /**
     * Execute the console command.
     */
    public function handle(MembershipLifecycleService $lifecycleService): int
    {
        $this->info('Starting automated membership freeze and lifecycle processing...');

        $gymId = $this->option('gym');
        $gym = $gymId ? Gym::find($gymId) : null;

        if ($gymId && !$gym) {
            $this->error("Gym with ID {$gymId} not found.");
            return self::FAILURE;
        }

        // 1. Process expired freezes
        $freezeResult = $lifecycleService->processExpiredFreezes($gym);
        $this->line("Found {$freezeResult['total_found']} expired freeze(s). Processed: {$freezeResult['processed_count']}, Failed: {$freezeResult['failed_count']}.");

        foreach ($freezeResult['processed'] as $item) {
            $this->info(" -> Freeze #{$item['freeze_id']} (Booking #{$item['booking_id']}) resumed. Extended by {$item['extended_days']} day(s) to {$item['new_expire_date']}.");
        }

        foreach ($freezeResult['failed'] as $item) {
            $this->error(" -> Freeze #{$item['freeze_id']} failed: {$item['error']}");
        }

        // 2. Process scheduled and expired membership transitions
        $transitions = $lifecycleService->processScheduledTransitions($gym);
        $this->line("Transitioned {$transitions['activated']} scheduled pass(es) to active, and {$transitions['expired']} pass(es) to expired.");

        $this->info('Membership freeze and lifecycle processing completed successfully.');

        return self::SUCCESS;
    }
}
